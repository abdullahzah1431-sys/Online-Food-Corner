// database/queries/concurrency-test.js - CONCURRENCY (Feature 6)
// Two users try to take the LAST plate at exactly the same moment. Only one can win.
// Also shows the version field (optimistic locking).
// Run: npm run db:concurrency   (from the backend folder, after seeding)
const { connectDB, client } = require("../../backend/config/db");

// Same atomic update the backend uses: check (stock >= 1) and decrease in ONE step
function takeLastPlate(col, user) {
  return col.findOneAndUpdate(
    { name: /Last Plate Biryani/, stock: { $gte: 1 } },
    { $inc: { stock: -1, version: 1 } },
    { returnDocument: "after" }
  ).then((doc) => console.log(`${user}: ${doc ? "GOT the plate" : "OUT OF STOCK"}`));
}

async function lastPlateTest(col) {
  await col.updateOne({ name: /Last Plate Biryani/ }, { $set: { stock: 1 } });
  console.log("Last Plate Biryani stock = 1. Two users order at the same time:");
  await Promise.all([takeLastPlate(col, "User A"), takeLastPlate(col, "User B")]);
  const after = await col.findOne({ name: /Last Plate Biryani/ });
  console.log(`Stock after: ${after.stock} (never negative)`);
}

// Version field: an update only works if nobody changed the document since we read it
async function versionTest(col) {
  const doc = await col.findOne({ name: /Last Plate Biryani/ });
  console.log(`\nBoth admins read the item at version ${doc.version}`);
  const first = await col.updateOne({ _id: doc._id, version: doc.version }, { $set: { price: 550 }, $inc: { version: 1 } });
  console.log(`Admin 1 saves -> modified ${first.modifiedCount}`);
  const second = await col.updateOne({ _id: doc._id, version: doc.version }, { $set: { price: 450 }, $inc: { version: 1 } });
  console.log(`Admin 2 saves with old version -> modified ${second.modifiedCount} (refused, data was stale)`);
  await col.updateOne({ _id: doc._id }, { $set: { price: 500, stock: 1 } });       // reset for next time
}

async function main() {
  try {
    const col = (await connectDB()).collection("menuItems");
    if (!(await col.findOne({ name: /Last Plate Biryani/ }))) throw new Error("Run npm run db:seed first");
    await lastPlateTest(col);
    await versionTest(col);
  } catch (err) {
    console.error("Concurrency test failed:", err.message);
    process.exitCode = 1;
  } finally {
    await client.close();
  }
}

main();
