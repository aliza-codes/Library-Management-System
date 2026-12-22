// Advanced queries
db = db.getSiblingDB("libraryDB");
const TODAY = new Date("2026-12-21T00:00:00Z");
const show = (n, t, v) => { print(`\n=== Q${n}. ${t} ===`); printjson(v); };

show(1, "Overdue loans, oldest first", db.loans.find({ status: "issued", dueDate: { $lt: TODAY } }, { _id: 0, memberName: 1, bookTitle: 1, dueDate: 1 }).sort({ dueDate: 1 }).limit(3).toArray());
show(2, "Full-text search on title/author", db.books.find({ $text: { $search: "\"Artificial Intelligence\"" } }, { _id: 0, title: 1, score: { $meta: "textScore" } }).sort({ score: { $meta: "textScore" } }).limit(3).toArray());
show(3, "Databases OR Programming, 2022+, with a copy free", db.books.find({ category: { $in: ["Databases", "Programming"] }, year: { $gte: 2022 }, availableCopies: { $gt: 0 } }, { _id: 0, title: 1, year: 1, availableCopies: 1 }).limit(3).toArray());
show(4, "Members with unpaid fines", db.loans.aggregate([
  { $match: { "fine.paid": false } },
  { $group: { _id: "$memberId", member: { $first: "$memberName" }, due: { $sum: "$fine.amount" } } },
  { $sort: { due: -1, _id: 1 } }, { $limit: 3 }, { $project: { _id: 0 } }]).toArray());
show(5, "Books never currently on loan in a category (anti-join)", db.books.aggregate([
  { $match: { category: "Databases" } },
  { $lookup: { from: "loans", localField: "_id", foreignField: "bookId", pipeline: [{ $match: { status: "issued" } }], as: "open" } },
  { $match: { open: { $size: 0 } } }, { $limit: 3 }, { $project: { _id: 0, title: 1 } }]).toArray());
show(6, "Members who reached their borrowing limit", db.members.find({ $expr: { $eq: ["$activeLoans", "$maxBooks"] } }, { _id: 0, membershipNo: 1, name: 1, type: 1, activeLoans: 1 }).limit(3).toArray());
