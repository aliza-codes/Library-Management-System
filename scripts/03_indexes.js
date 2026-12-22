// Unique indexes enforce integrity; the others speed up frequent queries.
db = db.getSiblingDB("libraryDB");
db.books.createIndex({ isbn: 1 }, { unique: true });
db.books.createIndex({ category: 1, year: -1 });
db.books.createIndex({ title: "text", "authors.name": "text" });
db.copies.createIndex({ barcode: 1 }, { unique: true });
db.copies.createIndex({ bookId: 1, status: 1 });
db.members.createIndex({ membershipNo: 1 }, { unique: true });
db.members.createIndex({ email: 1 }, { unique: true });
db.staff.createIndex({ email: 1 }, { unique: true });
db.loans.createIndex({ memberId: 1, issueDate: -1 });
db.loans.createIndex({ status: 1, dueDate: 1 });
db.loans.createIndex({ issueDate: 1 });
// A physical copy can be on only ONE open loan at a time
db.loans.createIndex({ copyId: 1 }, { unique: true, partialFilterExpression: { status: "issued" }, name: "one_open_loan_per_copy" });
// A member can hold only one pending reservation per book
db.reservations.createIndex({ memberId: 1, bookId: 1 }, { unique: true, partialFilterExpression: { status: "pending" }, name: "one_pending_reservation" });
db.reservations.createIndex({ bookId: 1, status: 1, reservedAt: 1 });
print("Indexes created");
