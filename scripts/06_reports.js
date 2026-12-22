// Aggregation pipeline reports
db = db.getSiblingDB("libraryDB");
const TODAY = new Date("2026-12-21T00:00:00Z");
const report = (t, c, p) => { print(`\n=== ${t} ===`); printjson(db[c].aggregate(p).toArray()); };

report("R1. Top 5 most borrowed books", "loans", [
  { $group: { _id: "$bookId", title: { $first: "$bookTitle" }, timesBorrowed: { $sum: 1 } } },
  { $sort: { timesBorrowed: -1, _id: 1 } }, { $limit: 5 }, { $project: { _id: 0 } }]);

report("R2. Monthly issues in 2026", "loans", [
  { $match: { issueDate: { $gte: new Date("2026-01-01"), $lt: new Date("2027-01-01") } } },
  { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$issueDate" } }, loans: { $sum: 1 } } },
  { $sort: { _id: 1 } }]);

report("R3. Borrowing by category", "loans", [
  { $group: { _id: "$bookId", n: { $sum: 1 } } },
  { $lookup: { from: "books", localField: "_id", foreignField: "_id", as: "book" } },
  { $unwind: "$book" },
  { $group: { _id: "$book.category", loans: { $sum: "$n" } } },
  { $sort: { loans: -1 } }]);

report("R4. Fines collected and outstanding", "loans", [
  { $match: { "fine.amount": { $gt: 0 } } },
  { $group: { _id: { $cond: ["$fine.paid", "collected", "outstanding"] }, amountPKR: { $sum: "$fine.amount" }, loans: { $sum: 1 } } },
  { $sort: { _id: 1 } }]);

report("R5. Activity by member type", "loans", [
  { $lookup: { from: "members", localField: "memberId", foreignField: "_id", as: "m" } },
  { $unwind: "$m" },
  { $group: { _id: "$m.type", loans: { $sum: 1 }, members: { $addToSet: "$memberId" } } },
  { $project: { loans: 1, borrowers: { $size: "$members" }, avgPerBorrower: { $round: [{ $divide: ["$loans", { $size: "$members" }] }, 1] } } },
  { $sort: { loans: -1 } }]);

report("R6. Overdue dashboard ($facet)", "loans", [
  { $match: { status: "issued", dueDate: { $lt: TODAY } } },
  { $set: { daysLate: { $dateDiff: { startDate: "$dueDate", endDate: TODAY, unit: "day" } } } },
  { $facet: {
    totals: [{ $group: { _id: null, overdue: { $sum: 1 }, estimatedFinePKR: { $sum: { $multiply: ["$daysLate", 10] } } } }],
    byAge: [{ $bucket: { groupBy: "$daysLate", boundaries: [1, 8, 15, 31], default: "31+", output: { loans: { $sum: 1 } } } }]
  } }]);
