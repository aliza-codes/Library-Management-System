// Automated test cases
db = db.getSiblingDB("libraryDB");
load(__dirname + "/lib.js");
db = db.getSiblingDB("libraryDB");
let pass = 0, fail = 0;
function check(id, name, fn, expected) {
  let actual = "Success";
  try { if (fn() === false) actual = "Check failed"; }
  catch (e) {
    const code = e.code ?? e.writeErrors?.[0]?.code;
    actual = code === 11000 ? "Duplicate key error" : code === 121 ? "Validation error" : e.message;
  }
  const ok = actual === expected;
  ok ? pass++ : fail++;
  print(`${id} | ${name} | ${expected} | ${actual} | ${ok ? "PASS" : "FAIL"}`);
}
const staffId = db.staff.findOne()._id;
const good = n => ({ membershipNo: "LIB-8000" + n, name: "Test User", email: `test${n}@example.com`, type: "student", status: "active", maxBooks: Int32(3), activeLoans: Int32(0), joinedAt: new Date() });

check("TC01", "Insert valid member", () => db.members.insertOne(good(1)).acknowledged, "Success");
check("TC02", "Duplicate member email", () => db.members.insertOne({ ...good(2), email: "test1@example.com" }), "Duplicate key error");
check("TC03", "Duplicate ISBN", () => { const b = db.books.findOne(); delete b._id; db.books.insertOne(b); }, "Duplicate key error");
check("TC04", "Missing required name", () => { const m = good(3); delete m.name; db.members.insertOne(m); }, "Validation error");
check("TC05", "Invalid email format", () => db.members.insertOne({ ...good(4), email: "wrong" }), "Validation error");
check("TC06", "Invalid member type", () => db.members.insertOne({ ...good(5), type: "guest" }), "Validation error");
check("TC07", "Negative available copies", () => db.books.updateOne({}, { $set: { availableCopies: Int32(-1) } }), "Validation error");
check("TC08", "Due date before issue date", () => db.loans.updateOne({ status: "issued" }, { $set: { dueDate: new Date("2000-01-01") } }), "Validation error");
check("TC09", "Second open loan on same copy", () => { const l = db.loans.findOne({ status: "issued" }); delete l._id; db.loans.insertOne(l); }, "Duplicate key error");

const free = db.copies.find({ status: "available" }).limit(5).toArray().map(c => c.barcode);
const book0 = db.copies.findOne({ barcode: free[0] }).bookId;
const before = db.books.findOne({ _id: book0 }).availableCopies;
check("TC10", "Issue an available copy", () => { issueBook("LIB-80001", free[0], staffId, new Date("2026-12-01")); return db.books.findOne({ _id: book0 }).availableCopies === before - 1; }, "Success");
check("TC11", "Issue an already issued copy", () => issueBook("LIB-80001", free[0], staffId), "Copy is not available");
check("TC12", "Exceed borrowing limit", () => { [1, 2, 3].forEach(i => issueBook("LIB-80001", free[i], staffId)); }, "Borrowing limit reached");
check("TC13", "Failed issue is rolled back", () => db.copies.findOne({ barcode: free[3] }).status === "available" && db.members.findOne({ membershipNo: "LIB-80001" }).activeLoans === 3, "Success");
check("TC14", "Late return: 6 days = PKR 60", () => returnBook(free[0], new Date("2026-12-21")).fine === 60, "Success");
check("TC15", "Return a copy with no open loan", () => returnBook(free[0]), "No open loan for this copy");
db.members.insertOne(good(6));
const m6 = db.members.findOne({ membershipNo: "LIB-80006" })._id;
const book1 = db.copies.findOne({ barcode: free[1] }).bookId;
const res = () => db.reservations.insertOne({ memberId: m6, bookId: book1, reservedAt: new Date(), status: "pending" });
check("TC16", "Reserve a book", () => res().acknowledged, "Success");
check("TC17", "Duplicate pending reservation", res, "Duplicate key error");
check("TC18", "Return holds copy for reserver", () => { returnBook(free[1]); return db.copies.findOne({ barcode: free[1] }).status === "reserved"; }, "Success");
check("TC19", "Other member cannot take held copy", () => issueBook("LIB-00002", free[1], staffId), "Copy is not available");
check("TC20", "Reserver collects held copy", () => !!issueBook("LIB-80006", free[1], staffId), "Success");
check("TC21", "Email lookup uses an index", () => { const e = db.members.find({ email: "test1@example.com" }).explain("executionStats"); return e.executionStats.totalDocsExamined === 1; }, "Success");
check("TC22", "Copy counters match copy statuses", () => db.books.aggregate([
  { $lookup: { from: "copies", localField: "_id", foreignField: "bookId", pipeline: [{ $match: { status: "available" } }], as: "a" } },
  { $match: { $expr: { $ne: ["$availableCopies", { $size: "$a" }] } } }]).toArray().length === 0, "Success");
check("TC23", "Renew a loan twice", () => renewBook(free[2]) && renewBook(free[2]), "Success");
check("TC24", "Third renewal refused", () => renewBook(free[2]), "Renewal limit reached");
print(`\nTOTAL ${pass + fail}  PASSED ${pass}  FAILED ${fail}`);
