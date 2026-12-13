// database/queries/validation-test.js - VALIDATION (Feature 1): show invalid inserts being REJECTED
// Run: npm run db:validation-test   (from the backend folder)
const { connectDB, client } = require("../../backend/config/db");

const HASH = "$2a$10$JBburT6eUBgBvkKY8ITDeeJj33le99ZdtcpPcKzox7fGRJCTzzLXK";   // a real bcrypt hash (60 chars)

const USER_TESTS = [
  { label: "user: email without @", doc: { name: "Test User", email: "test.food.com", passwordHash: HASH, role: "customer" } },
  { label: "user: plain-text password (not hashed)", doc: { name: "Test User", email: "test@food.com", passwordHash: "my-plain-password", role: "customer" } },
  { label: "user: role 'superadmin' (not allowed)", doc: { name: "Test User", email: "test@food.com", passwordHash: HASH, role: "superadmin" } },
  { label: "user: missing name", doc: { email: "test@food.com", passwordHash: HASH, role: "customer" } },
  { label: "user: valid document", doc: { name: "Test User", email: "validation-test@food.com", passwordHash: HASH, role: "customer" } },
];

const TESTS = [
  { label: "price 5 (below minimum 50)", doc: { name: "Zinger", category: "Burger", price: 5, stock: 10, restaurant: "Burger Hub" } },
  { label: "category 'Shoes' (not allowed)", doc: { name: "Zinger", category: "Shoes", price: 550, stock: 10, restaurant: "Burger Hub" } },
  { label: "missing required field 'stock'", doc: { name: "Zinger", category: "Burger", price: 550, restaurant: "Burger Hub" } },
  { label: "price is text, not a number", doc: { name: "Zinger", category: "Burger", price: "cheap", stock: 10, restaurant: "Burger Hub" } },
  { label: "valid document", doc: { name: "Valid Zinger", category: "Burger", price: 550, stock: 10, restaurant: "Burger Hub", version: 1 } },
];

async function tryInsert(col, test) {
  try {
    const result = await col.insertOne(test.doc);
    await col.deleteOne({ _id: result.insertedId });                 // remove the valid test document again
    console.log(`[ACCEPTED] ${test.label}`);
  } catch (err) {
    const reason = err.code === 121 ? "Document failed validation" : err.message;
    console.log(`[REJECTED] ${test.label} -> ${reason}`);
  }
}

async function main() {
  try {
    const db = await connectDB();
    console.log("--- users collection ---");
    for (const test of USER_TESTS) await tryInsert(db.collection("users"), test);
    console.log("--- menuItems collection ---");
    for (const test of TESTS) await tryInsert(db.collection("menuItems"), test);
  } catch (err) {
    console.error("Validation test failed:", err.message);
    process.exitCode = 1;
  } finally {
    await client.close();
  }
}

main();
