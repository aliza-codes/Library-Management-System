# Demonstration guide (about 8 minutes)
Before the demo, run scripts 01 to 03.

1. Problem and ER diagram (1 min).
2. Compass: show the six collections, one document each, the validators and indexes (1 min).
3. `04_crud.js`, `05_queries.js`, `06_reports.js` (2 min).
4. Live transaction in mongosh (2 min):

       load("scripts/lib.js")
       const s = db.staff.findOne()._id
       issueBook("LIB-00002", "BC-0001-1", s)
       issueBook("LIB-00003", "BC-0001-1", s)   // fails: copy not available
       returnBook("BC-0001-1")

   If LIB-00002 is suspended or at the limit, use another membership number.
5. `07_performance.js`: explain COLLSCAN and IXSCAN (1 min).
6. `08_tests.js` (1 min).

## Likely viva questions
- **Why reference loans instead of embedding them in members?** History grows without limit and a document is capped at 16 MB.
- **Why are authors embedded?** They are few, rarely change and are always read with the book.
- **Why store memberName and bookTitle in loans?** Reports avoid a join, and the loan keeps the name as it was when issued.
- **How is double issue prevented?** A status check inside a transaction plus a partial unique index on copyId.
- **What does totalDocsExamined show?** How many documents MongoDB read to answer the query.
- **Why a replica set?** Multi-document transactions require it.
