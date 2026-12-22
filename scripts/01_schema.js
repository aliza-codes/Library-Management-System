// Creates the database, collections and JSON Schema validators.
// WARNING: drops the existing libraryDB so the project can be rebuilt from scratch.
db = db.getSiblingDB("libraryDB");
db.dropDatabase();

function create(name, required, properties, expr) {
  const schema = { $jsonSchema: { bsonType: "object", required, properties } };
  db.createCollection(name, {
    validator: expr ? { $and: [schema, { $expr: expr }] } : schema,
    validationLevel: "strict",
    validationAction: "error"
  });
}
const str = { bsonType: "string", minLength: 1 };
const int = { bsonType: ["int", "long"], minimum: 0 };
const date = { bsonType: "date" };
const id = { bsonType: "objectId" };
const email = { bsonType: "string", pattern: "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$" };
const oneOf = (...v) => ({ enum: v });

create("books", ["isbn", "title", "authors", "category", "publisher", "year", "totalCopies", "availableCopies"], {
  isbn: { bsonType: "string", pattern: "^978[0-9]{10}$" },
  title: str,
  authors: { bsonType: "array", minItems: 1, items: { bsonType: "object", required: ["name"], properties: { name: str, country: str } } },
  category: str,
  publisher: { bsonType: "object", required: ["name"], properties: { name: str, city: str } },
  year: { bsonType: ["int", "long"], minimum: 1450, maximum: 2100 },
  totalCopies: int,
  availableCopies: int
}, { $lte: ["$availableCopies", "$totalCopies"] });

create("copies", ["bookId", "barcode", "shelf", "status"], {
  bookId: id, barcode: str, shelf: str,
  status: oneOf("available", "issued", "reserved", "lost")
});

create("members", ["membershipNo", "name", "email", "type", "status", "maxBooks", "activeLoans", "joinedAt"], {
  membershipNo: { bsonType: "string", pattern: "^LIB-[0-9]{5}$" },
  name: str, email,
  phone: str,
  type: oneOf("student", "faculty", "public"),
  status: oneOf("active", "suspended"),
  maxBooks: int, activeLoans: int,
  address: { bsonType: "object", properties: { city: str, street: str } },
  joinedAt: date
}, { $lte: ["$activeLoans", "$maxBooks"] });

create("staff", ["name", "email", "role"], {
  name: str, email, role: oneOf("librarian", "assistant", "admin")
});

create("loans", ["memberId", "bookId", "copyId", "staffId", "memberName", "bookTitle", "issueDate", "dueDate", "status", "renewals", "fine"], {
  memberId: id, bookId: id, copyId: id, staffId: id,
  memberName: str, bookTitle: str,
  issueDate: date, dueDate: date, returnDate: date,
  status: oneOf("issued", "returned"),
  renewals: { bsonType: ["int", "long"], minimum: 0, maximum: 2 },
  fine: { bsonType: "object", required: ["amount", "paid"], properties: { amount: { bsonType: ["int", "long", "double"], minimum: 0 }, paid: { bsonType: "bool" } } }
}, { $and: [
  { $gt: ["$dueDate", "$issueDate"] },
  { $or: [ { $ne: ["$status", "returned"] }, { $gte: ["$returnDate", "$issueDate"] } ] }
] });

create("reservations", ["memberId", "bookId", "reservedAt", "status"], {
  memberId: id, bookId: id, copyId: id, reservedAt: date,
  status: oneOf("pending", "ready", "fulfilled", "cancelled")
});

print("Created collections: " + db.getCollectionNames().sort().join(", "));
