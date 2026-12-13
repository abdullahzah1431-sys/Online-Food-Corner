// database/indexes/indexes.js - INDEXES (Feature 2)
// Run: npm run db:indexes   (from the backend folder)
// createIndex does nothing if the index already exists, so this is safe to run again.
const { connectDB, client } = require("../../backend/config/db");

// Creates one index. If the same index already exists under another name
// (MongoDB error 85/86), the existing one is kept instead of stopping the script.
async function ensureIndex(col, keys, options = {}) {
  try {
    await col.createIndex(keys, options);
  } catch (err) {
    if (err.code !== 85 && err.code !== 86) throw err;
    console.log(`${col.collectionName}: index on ${JSON.stringify(keys)} already exists - kept it`);
  }
}

async function createIndexes(db) {
  // users: login looks up by email; unique stops duplicate accounts
  await ensureIndex(db.collection("users"), { email: 1 }, { unique: true });              // UNIQUE

  // menuItems: menu filter by category, and by category + max price
  await ensureIndex(db.collection("menuItems"), { category: 1 });                          // SINGLE-FIELD
  await ensureIndex(db.collection("menuItems"), { category: 1, price: 1 });                // COMPOUND (equality, then range)

  // orders: "My orders" (one user, newest first) and filtering by status
  await ensureIndex(db.collection("orders"), { userId: 1, createdAt: -1 });                // COMPOUND
  await ensureIndex(db.collection("orders"), { status: 1 });                               // SINGLE-FIELD
}

async function printIndexes(db) {
  for (const name of ["users", "menuItems", "orders"]) {
    const indexes = await db.collection(name).indexes();
    console.log(`${name.padEnd(10)}: ${indexes.map((i) => i.name + (i.unique ? " (unique)" : "")).join(", ")}`);
  }
}

async function main() {
  try {
    const db = await connectDB();
    await createIndexes(db);
    await printIndexes(db);
  } catch (err) {
    console.error("Could not create indexes:", err.message);
    process.exitCode = 1;
  } finally {
    await client.close();
  }
}

if (require.main === module) main();

module.exports = { createIndexes };