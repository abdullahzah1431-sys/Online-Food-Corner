// database/schema/validators.js - VALIDATION (Feature 1): $jsonSchema rules
// Run: npm run db:validators   (from the backend folder)
// Safe to run again: a missing collection is created, an existing one gets its rules updated.
const { connectDB, client } = require("../../backend/config/db");

const CATEGORIES = ["Pizza", "Burger", "Biryani", "Karahi", "BBQ", "Chinese", "Drinks", "Dessert"];

// users: the login data. MongoDB itself refuses a bad email, an unknown role,
// or a password that was NOT hashed with bcrypt (a bcrypt hash starts with $2a$ / $2b$ / $2y$ and is 60 chars).
const usersSchema = {
  bsonType: "object",
  required: ["name", "email", "passwordHash", "role"],
  properties: {
    name: { bsonType: "string", minLength: 2, maxLength: 50 },
    email: { bsonType: "string", maxLength: 100, pattern: "^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$" },
    passwordHash: { bsonType: "string", minLength: 60, maxLength: 60, pattern: "^\\$2[aby]\\$" },
    role: { enum: ["admin", "customer"] },
  },
};

const menuItemsSchema = {
  bsonType: "object",
  required: ["name", "category", "price", "stock", "restaurant"],
  properties: {
    name: { bsonType: "string", minLength: 2 },
    category: { enum: CATEGORIES },
    price: { bsonType: ["int", "double"], minimum: 50, maximum: 10000 },
    stock: { bsonType: "int", minimum: 0 },
    restaurant: { bsonType: "string" },
    rating: { bsonType: ["int", "double"], minimum: 0, maximum: 5 },
    version: { bsonType: "int" },
  },
};

const orderLineSchema = {
  bsonType: "object",
  required: ["itemId", "qty", "price"],
  properties: {
    itemId: { bsonType: "objectId" },
    qty: { bsonType: "int", minimum: 1, maximum: 20 },
    price: { bsonType: ["int", "double"], minimum: 0 },
  },
};

const ordersSchema = {
  bsonType: "object",
  required: ["userId", "items", "total", "status", "createdAt"],
  properties: {
    userId: { bsonType: "objectId" },
    items: { bsonType: "array", minItems: 1, items: orderLineSchema },
    total: { bsonType: ["int", "double"], minimum: 0 },
    status: { enum: ["placed", "preparing", "delivered", "cancelled"] },
    createdAt: { bsonType: "date" },
  },
};

const VALIDATORS = {
  users: { $jsonSchema: usersSchema },
  menuItems: { $jsonSchema: menuItemsSchema },
  orders: { $jsonSchema: ordersSchema },
};

async function applyValidators(db) {
  const existing = (await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name);
  for (const [name, validator] of Object.entries(VALIDATORS)) {
    const options = { validator, validationLevel: "strict", validationAction: "error" };
    if (existing.includes(name)) {
      await db.command({ collMod: name, ...options });
      console.log(`Validator updated on '${name}'`);
    } else {
      await db.createCollection(name, options);
      console.log(`Collection '${name}' created with validator`);
    }
  }
}

async function main() {
  try {
    await applyValidators(await connectDB());
  } catch (err) {
    console.error("Could not apply validators:", err.message);
    process.exitCode = 1;
  } finally {
    await client.close();
  }
}

if (require.main === module) main();

module.exports = { VALIDATORS, CATEGORIES, applyValidators };
