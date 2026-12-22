// CRUD demonstration. Cleans up after itself.
db = db.getSiblingDB("libraryDB");
const show = (t, v) => { print("\n=== " + t + " ==="); printjson(v); };

show("CREATE book", db.books.insertOne({ isbn: "9789999999999", title: "MongoDB in Practice", authors: [{ name: "Sara Khan" }], category: "Databases", publisher: { name: "Sample Press" }, year: Int32(2026), totalCopies: Int32(0), availableCopies: Int32(0) }));
show("CREATE member", db.members.insertOne({ membershipNo: "LIB-90001", name: "Demo Member", email: "demo@example.com", type: "student", status: "active", maxBooks: Int32(3), activeLoans: Int32(0), joinedAt: new Date() }));
show("READ one", db.books.findOne({ isbn: "9789999999999" }, { _id: 0, title: 1, authors: 1, category: 1 }));
show("READ with filter, sort, limit", db.books.find({ category: "Databases", year: { $gte: 2020 } }, { _id: 0, title: 1, year: 1 }).sort({ year: -1, title: 1 }).limit(3).toArray());
show("UPDATE set and push", db.books.updateOne({ isbn: "9789999999999" }, { $set: { year: Int32(2025) }, $push: { authors: { name: "Omar Ali" } } }));
show("UPDATE many", db.members.updateMany({ membershipNo: "LIB-90001" }, { $set: { status: "suspended" } }));
show("DELETE member", db.members.deleteOne({ membershipNo: "LIB-90001" }));
show("DELETE book", db.books.deleteOne({ isbn: "9789999999999" }));
