// database/seed/seed.js - LARGE DATA (Feature 8): 10,000 documents with insertMany
// Run: npm run db:seed   (from the backend folder)
// Clears users, menuItems and orders, then fills them again with demo data.
const path = require("path");
const { createRequire } = require("module");
const { connectDB, client } = require("../../backend/config/db");
const { CATEGORIES } = require("../schema/validators");

const backendRequire = createRequire(path.join(__dirname, "..", "..", "backend", "package.json"));
const bcrypt = backendRequire("bcryptjs");

const RESTAURANTS = ["Lahore Grill", "Karachi Kitchen", "Pizza Point", "Burger Hub", "Desi Dhaba", "Wok Express", "Sweet Tooth", "BBQ Tonight"];
const ADJECTIVES = ["Spicy", "Classic", "Special", "Cheesy", "Smoky", "Crispy", "Royal", "Masala", "Family", "Mini"];
const STATUSES = ["placed", "preparing", "delivered", "delivered", "delivered", "cancelled"];
const TOTAL_ITEMS = 10000;
const BATCH_SIZE = 1000;

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const randomInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

async function seedUsers(db) {
  const password = process.env.SEED_PASSWORD;
  if (!password) throw new Error("SEED_PASSWORD is missing in backend/.env");
  const passwordHash = await bcrypt.hash(password, 10);
  const users = [
    { name: "Admin", email: "admin@food.com", passwordHash, role: "admin" },
    { name: "Ali Customer", email: "ali@food.com", passwordHash, role: "customer" },
  ];
  for (let i = 1; i <= 50; i++) users.push({ name: `Customer ${i}`, email: `c${i}@food.com`, passwordHash, role: "customer" });
  await db.collection("users").insertMany(users);
  console.log(`Users: ${users.length}`);
}

function makeMenuItem(number) {
  const category = pick(CATEGORIES);
  return {
    name: `${pick(ADJECTIVES)} ${category} #${number}`,
    category,
    price: randomInt(150, 2999),
    stock: randomInt(5, 100),
    restaurant: pick(RESTAURANTS),
    rating: Math.round((2.5 + Math.random() * 2.5) * 10) / 10,
    version: 1,
  };
}

async function seedMenuItems(db) {
  const col = db.collection("menuItems");
  for (let start = 0; start < TOTAL_ITEMS; start += BATCH_SIZE) {
    const batch = [];
    for (let i = 1; i <= BATCH_SIZE; i++) batch.push(makeMenuItem(start + i));
    await col.insertMany(batch, { ordered: false });                       // insertMany, 1000 at a time
    process.stdout.write(`\rMenu items: ${start + BATCH_SIZE}`);
  }
  await col.insertOne({ name: "Last Plate Biryani (concurrency demo)", category: "Biryani",
    price: 500, stock: 1, restaurant: "Desi Dhaba", rating: 5, version: 1 });
  console.log(" + 1 'Last Plate Biryani' (stock 1)");
}

function makeOrder(customers, items) {
  const lines = [];
  for (let k = 0; k < randomInt(1, 3); k++) {
    const item = pick(items);
    lines.push({ itemId: item._id, qty: randomInt(1, 3), price: item.price });
  }
  return {
    userId: pick(customers)._id,
    items: lines,
    total: lines.reduce((sum, l) => sum + l.qty * l.price, 0),
    status: pick(STATUSES),
    createdAt: new Date(Date.now() - randomInt(0, 59) * 86400000),
  };
}

async function seedOrders(db) {
  const items = await db.collection("menuItems").find({}, { projection: { price: 1 } }).limit(2000).toArray();
  const customers = await db.collection("users").find({ role: "customer" }, { projection: { _id: 1 } }).toArray();
  const orders = Array.from({ length: 3000 }, () => makeOrder(customers, items));
  await db.collection("orders").insertMany(orders);
  console.log(`Orders: ${orders.length}`);
}

async function main() {
  try {
    const db = await connectDB();
    for (const name of ["users", "menuItems", "orders"]) await db.collection(name).deleteMany({});
    await seedUsers(db);
    await seedMenuItems(db);
    await seedOrders(db);
    console.log(`Done. Login with admin@food.com or ali@food.com (password from SEED_PASSWORD in .env)`);
  } catch (err) {
    console.error("\nSeeding failed:", err.message);
    process.exitCode = 1;
  } finally {
    await client.close();
  }
}

main();
