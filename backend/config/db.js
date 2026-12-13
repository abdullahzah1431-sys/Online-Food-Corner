// config/db.js - one shared MongoDB connection.
// The connection string comes from backend/.env, never from the code.
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const { MongoClient } = require("mongodb");

if (!process.env.MONGO_URI) {
  throw new Error("MONGO_URI is missing. Add it to backend/.env");
}

const DB_NAME = process.env.DB_NAME || "foodorder";
const client = new MongoClient(process.env.MONGO_URI);
let db = null;

async function connectDB() {
  if (!db) {
    await client.connect();
    db = client.db(DB_NAME);
    console.log(`Connected to MongoDB -> ${DB_NAME}`);
  }
  return db;
}

function getDB() {
  if (!db) throw new Error("Database is not connected yet");
  return db;
}

module.exports = { connectDB, getDB, client, DB_NAME };
