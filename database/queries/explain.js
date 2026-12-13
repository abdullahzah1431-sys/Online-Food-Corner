// database/queries/explain.js - QUERY OPTIMIZATION (Feature 3)
// Runs .explain("executionStats") on the same query before and after adding the index.
// Run: npm run db:explain   (from the backend folder, after seeding)
const { connectDB, client } = require("../../backend/config/db");
const { createIndexes } = require("../indexes/indexes");

const QUERY = { category: "Pizza", price: { $lt: 500 } };

function printStats(label, explain) {
  const s = explain.executionStats;
  const plan = JSON.stringify(explain.queryPlanner.winningPlan).includes("IXSCAN") ? "IXSCAN (index)" : "COLLSCAN (full scan)";
  console.log(`\n=== ${label} ===`);
  console.log("Plan               :", plan);
  console.log("nReturned          :", s.nReturned);
  console.log("totalDocsExamined  :", s.totalDocsExamined);
  console.log("totalKeysExamined  :", s.totalKeysExamined);
  console.log("executionTimeMillis:", s.executionTimeMillis);
  return s;
}

async function main() {
  try {
    const db = await connectDB();
    const col = db.collection("menuItems");
    console.log("Query:", JSON.stringify(QUERY));

    await col.dropIndexes();                                                       // BEFORE: only _id is left
    const before = printStats("BEFORE index", await col.find(QUERY).explain("executionStats"));

    await createIndexes(db);                                                       // AFTER: indexes added back
    const after = printStats("AFTER index {category:1, price:1}", await col.find(QUERY).explain("executionStats"));

    console.log(`\ntotalDocsExamined: ${before.totalDocsExamined} -> ${after.totalDocsExamined}`);
    console.log(`time (ms):         ${before.executionTimeMillis} -> ${after.executionTimeMillis}`);
  } catch (err) {
    console.error("Explain test failed:", err.message);
    process.exitCode = 1;
  } finally {
    await client.close();
  }
}

main();
