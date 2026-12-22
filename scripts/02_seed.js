// Generates a repeatable sample dataset (fixed random seed). Run after 01_schema.js.
db = db.getSiblingDB("libraryDB");
let seed = 42;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];
const DAY = 86400000;
const TODAY = new Date("2026-12-21T00:00:00Z");
const addDays = (d, n) => new Date(d.getTime() + n * DAY);
const pad = (n, w) => String(n).padStart(w, "0");
const int32 = n => Int32(n);

const first = ["Ali","Ayesha","Hamza","Fatima","Usman","Zainab","Bilal","Maryam","Ahmed","Hira","Saad","Noor","Danish","Iqra","Faisal","Sana"];
const last = ["Khan","Malik","Ahmed","Raza","Butt","Sheikh","Chaudhry","Iqbal","Hussain","Qureshi"];
const cities = ["Faisalabad","Lahore","Karachi","Islamabad","Multan"];
const categories = ["Databases","Programming","Networks","Artificial Intelligence","Mathematics","Literature","History","Business"];
const words = ["Introduction to","Advanced","Principles of","Fundamentals of","Practical","Modern","Essentials of","Applied"];

const staff = ["Nadia Akram","Imran Saeed","Rabia Tariq","Kashif Mehmood"].map((name, i) => ({
  _id: ObjectId(), name, email: name.toLowerCase().replace(" ", ".") + "@library.example", role: i === 0 ? "admin" : "librarian"
}));
db.staff.insertMany(staff);

const books = [];
for (let i = 1; i <= 500; i++) {
  const category = pick(categories);
  books.push({
    _id: ObjectId(), isbn: "978" + pad(i, 10),
    title: `${pick(words)} ${category}, Vol. ${i}`,
    authors: [{ name: `${pick(first)} ${pick(last)}`, country: "Pakistan" }],
    category, publisher: { name: pick(["Sample Press","Campus Books","Demo House"]), city: pick(cities) },
    year: int32(2000 + Math.floor(rnd() * 26)), tags: [category.toLowerCase()],
    totalCopies: int32(3), availableCopies: int32(3)
  });
}
const copies = [];
books.forEach((b, i) => {
  for (let c = 1; c <= 3; c++) copies.push({ _id: ObjectId(), bookId: b._id, barcode: `BC-${pad(i + 1, 4)}-${c}`, shelf: `${b.category.slice(0, 3).toUpperCase()}-${1 + (i % 20)}`, status: "available" });
});

const limits = { student: 3, faculty: 5, public: 2 };
const members = [];
for (let i = 1; i <= 2000; i++) {
  const type = pick(["student","student","student","faculty","public"]);
  const name = `${pick(first)} ${pick(last)}`;
  members.push({
    _id: ObjectId(), membershipNo: "LIB-" + pad(i, 5), name, email: `member${i}@example.com`,
    phone: "0300-" + pad(i, 7), type, status: rnd() < 0.03 ? "suspended" : "active",
    maxBooks: int32(limits[type]), activeLoans: int32(0),
    address: { city: pick(cities), street: `Street ${1 + (i % 40)}` },
    joinedAt: addDays(new Date("2023-01-01"), Math.floor(rnd() * 700))
  });
}

const loans = [];
const loan = (m, copy, issueDate) => {
  const book = books[Math.floor(copies.indexOf(copy) / 3)];
  return { _id: ObjectId(), memberId: m._id, bookId: book._id, copyId: copy._id, staffId: pick(staff)._id,
    memberName: m.name, bookTitle: book.title, issueDate, dueDate: addDays(issueDate, 14),
    status: "issued", renewals: int32(0), fine: { amount: int32(0), paid: true } };
};
// Returned loans (history)
for (let i = 0; i < 50000; i++) {
  const l = loan(pick(members), copies[Math.floor(rnd() * copies.length)], addDays(new Date("2025-01-01"), Math.floor(rnd() * 690)));
  const kept = 1 + Math.floor(rnd() * 20);
  l.status = "returned";
  l.returnDate = addDays(l.issueDate, kept);
  const late = Math.max(0, kept - 14);
  l.fine = { amount: int32(late * 10), paid: late === 0 || rnd() < 0.85 };
  loans.push(l);
}
// Current loans: one per copy at most, respecting each member's limit
for (let i = 0; i < 400; i++) {
  const copy = copies[i * 3 + 1];
  let m;
  do { m = pick(members); } while (m.status !== "active" || m.activeLoans >= m.maxBooks);
  m.activeLoans = int32(Number(m.activeLoans) + 1);
  copy.status = "issued";
  const b = books[i];
  b.availableCopies = int32(2);
  loans.push(loan(m, copy, addDays(TODAY, -1 - Math.floor(rnd() * 30))));
}

db.books.insertMany(books);
db.copies.insertMany(copies);
db.members.insertMany(members);
db.loans.insertMany(loans);
db.getCollectionNames().sort().forEach(c => print(c.padEnd(14) + db[c].countDocuments()));
