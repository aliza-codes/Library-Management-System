# Library Management System (MongoDB)
Advanced Database Management Systems: PBL + CCP project. Instructor: M. Waleed Ashraf.

## Requirements
MongoDB Community Server (tested on 8.0), mongosh, MongoDB Compass (optional).

## One-time setup: replica set (needed for transactions)
1. Open `mongod.cfg` (Windows: `C:\Program Files\MongoDB\Server\<version>\bin\mongod.cfg`) as Administrator and add:

       replication:
         replSetName: rs0

2. Restart the "MongoDB Server" service.
3. Run once: `mongosh --eval "rs.initiate()"`

## Run (from this folder, in this order)
**Warning:** 01_schema.js drops any existing database named `libraryDB`.

    mongosh --file scripts/01_schema.js
    mongosh --file scripts/02_seed.js
    mongosh --file scripts/03_indexes.js
    mongosh --file scripts/04_crud.js
    mongosh --file scripts/05_queries.js
    mongosh --file scripts/06_reports.js
    mongosh --file scripts/07_performance.js
    mongosh --file scripts/08_tests.js

The tests change data, so rerun 01 to 03 before running them again.

## Folders
- `scripts/` database code (`lib.js` holds the issue, return and renew transactions)
- `docs/` report, ER diagram (PNG and draw.io), demo guide
- `results/` output from an actual run

All sample data is generated and fictional.
