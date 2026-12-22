// Compares explain("executionStats") without and with indexes.
db = db.getSiblingDB("libraryDB");
const TODAY = new Date("2026-12-21T00:00:00Z");
const member = db.members.findOne({ membershipNo: "LIB-00100" })._id;
const cases = [
  ["P1 Member by email", () => db.members.find({ email: "member1500@example.com" })],
  ["P2 Member loan history", () => db.loans.find({ memberId: member }).sort({ issueDate: -1 })],
  ["P3 Overdue loans", () => db.loans.find({ status: "issued", dueDate: { $lt: TODAY } }).sort({ dueDate: 1 })],
  ["P4 Loans in one week", () => db.loans.find({ issueDate: { $gte: new Date("2026-06-01"), $lt: new Date("2026-06-08") } })],
  ["P5 Book by ISBN", () => db.books.find({ isbn: "9780000000250" })]
];
function stages(p) { return !p ? [] : [p.stage, ...stages(p.inputStage)].filter(Boolean); }
function measure(q) {
  const times = [];
  let e;
  for (let i = 0; i < 7; i++) { e = q().explain("executionStats"); times.push(e.executionStats.executionTimeMillis); }
  times.sort((a, b) => a - b);
  const w = e.queryPlanner.winningPlan;
  return { plan: stages(w.queryPlan || w).join(" > "), returned: e.executionStats.nReturned, keys: e.executionStats.totalKeysExamined, docs: e.executionStats.totalDocsExamined, ms: times[3] };
}
["members", "loans", "books"].forEach(c => db[c].dropIndexes());
const before = cases.map(c => measure(c[1]));
load(__dirname + "/03_indexes.js");
db = db.getSiblingDB("libraryDB");
const results = cases.map((c, i) => ({ query: c[0], before: before[i], after: measure(c[1]) }));
print(JSON.stringify(results, null, 2));
