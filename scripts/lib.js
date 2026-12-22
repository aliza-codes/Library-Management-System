// Business operations as ACID transactions (requires a replica set).
db = db.getSiblingDB("libraryDB");
function inTransaction(work) {
  const session = db.getMongo().startSession();
  try {
    let result;
    session.withTransaction(() => { result = work(session.getDatabase("libraryDB")); });
    return result;
  } finally { session.endSession(); }
}
function issueBook(membershipNo, barcode, staffId, now = new Date()) {
  return inTransaction(t => {
    const copy = t.copies.findOne({ barcode });
    if (!copy) throw new Error("Unknown barcode");
    const m = t.members.findOne({ membershipNo });
    if (!m || m.status !== "active") throw new Error("Member not found or suspended");
    const held = copy.status === "reserved" && t.reservations.findOne({ copyId: copy._id, memberId: m._id, status: "ready" });
    if (copy.status !== "available" && !held) throw new Error("Copy is not available");
    // Conditional update: the limit is checked and incremented atomically
    const r = t.members.updateOne({ _id: m._id, $expr: { $lt: ["$activeLoans", "$maxBooks"] } }, { $inc: { activeLoans: Int32(1) } });
    if (r.modifiedCount !== 1) throw new Error("Borrowing limit reached");
    t.copies.updateOne({ _id: copy._id }, { $set: { status: "issued" } });
    const book = t.books.findOne({ _id: copy.bookId });
    if (held) t.reservations.updateOne({ _id: held._id }, { $set: { status: "fulfilled" } });
    else t.books.updateOne({ _id: book._id }, { $inc: { availableCopies: Int32(-1) } });
    return t.loans.insertOne({ memberId: m._id, bookId: book._id, copyId: copy._id, staffId, memberName: m.name, bookTitle: book.title,
      issueDate: now, dueDate: new Date(now.getTime() + 14 * 86400000), status: "issued", renewals: Int32(0), fine: { amount: Int32(0), paid: true } }).insertedId;
  });
}
function returnBook(barcode, now = new Date()) {
  return inTransaction(t => {
    const copy = t.copies.findOne({ barcode });
    const loan = copy && t.loans.findOne({ copyId: copy._id, status: "issued" });
    if (!loan) throw new Error("No open loan for this copy");
    const late = Math.max(0, Math.ceil((now - loan.dueDate) / 86400000));
    const fine = late * 10; // PKR 10 per late day
    t.loans.updateOne({ _id: loan._id }, { $set: { status: "returned", returnDate: now, fine: { amount: Int32(fine), paid: fine === 0 } } });
    t.members.updateOne({ _id: loan.memberId }, { $inc: { activeLoans: Int32(-1) } });
    const next = t.reservations.find({ bookId: loan.bookId, status: "pending" }).sort({ reservedAt: 1 }).limit(1).toArray()[0];
    if (next) {
      t.reservations.updateOne({ _id: next._id }, { $set: { status: "ready", copyId: copy._id } });
      t.copies.updateOne({ _id: copy._id }, { $set: { status: "reserved" } });
    } else {
      t.copies.updateOne({ _id: copy._id }, { $set: { status: "available" } });
      t.books.updateOne({ _id: loan.bookId }, { $inc: { availableCopies: Int32(1) } });
    }
    return { fine };
  });
}
// Renew: allowed up to 2 times, not when overdue or reserved by someone else
function renewBook(barcode, now = new Date()) {
  return inTransaction(t => {
    const copy = t.copies.findOne({ barcode });
    const loan = copy && t.loans.findOne({ copyId: copy._id, status: "issued" });
    if (!loan) throw new Error("No open loan for this copy");
    if (loan.dueDate < now) throw new Error("Overdue loan cannot be renewed");
    if (loan.renewals >= 2) throw new Error("Renewal limit reached");
    if (t.reservations.findOne({ bookId: loan.bookId, status: "pending" })) throw new Error("Book is reserved");
    t.loans.updateOne({ _id: loan._id }, { $set: { dueDate: new Date(loan.dueDate.getTime() + 14 * 86400000) }, $inc: { renewals: Int32(1) } });
    return true;
  });
}
