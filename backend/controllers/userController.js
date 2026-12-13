// controllers/userController.js - admin manages users (Access control: admin only)
const bcrypt = require("bcryptjs");
const { getDB } = require("../config/db");
const { dbErrorMessage } = require("../middleware/errorHandler");

// GET /api/admin/users (admin) - projection keeps passwordHash out of the response
async function listUsers(req, res) {
  try {
    const col = getDB().collection("users");
    const users = await col.find({}, { projection: { name: 1, email: 1, role: 1 } })
      .sort({ _id: -1 }).limit(10).toArray();
    res.json({ total: await col.countDocuments(), users });
  } catch (err) {
    res.status(500).json({ error: dbErrorMessage(err) });
  }
}

// POST /api/admin/users (admin) - can create an admin or a customer
// Input was already checked by validateNewUser (middleware/validate.js)
async function createUser(req, res) {
  try {
    const { name, email, password, role } = req.body;
    const passwordHash = await bcrypt.hash(password, 10);
    const result = await getDB().collection("users").insertOne({ name, email, passwordHash, role });
    res.status(201).json({ message: `User created as ${role}`, id: result.insertedId });
  } catch (err) {
    res.status(400).json({ error: dbErrorMessage(err) });
  }
}

module.exports = { listUsers, createUser };
