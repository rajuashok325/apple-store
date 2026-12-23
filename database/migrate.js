require("dotenv").config();
const fs = require("node:fs");
const path = require("node:path");
const db = require("../backend/shared/db");

async function migrate() {
  const sql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
  await db.query(sql);
  await db.pool.end();
  console.log("Database schema applied.");
}
migrate().catch((error) => {
  console.error("Migration failed:", error.message);
  process.exitCode = 1;
});
