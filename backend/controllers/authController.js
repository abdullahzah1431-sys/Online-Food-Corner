// controllers/authController.js - register and login
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { getDB } = require("../config/db");
const { dbErrorMessage } = require("../middleware/errorHandler");

// POST /api/auth/register - new accounts are always customers
// Input was already checked by validateRegister (middleware/validate.js)
async function register(req, res) {
  try {
    const { name, email, password } = req.body;
    const passwordHash = await bcrypt.hash(password, 10);
    await getDB().collection("users").insertOne({ name, email, passwordHash, role: "customer" });
    res.status(201).json({ message: "Registered, now login" });
  } catch (err) {
    res.status(400).json({ error: dbErrorMessage(err) });
  }
}

// POST /api/auth/login - returns a JWT token that carries the user's role
// Input was already checked by validateLogin (middleware/validate.js)
async function login(req, res) {
  try {
    const { email, password } = req.body;
    const user = await getDB().collection("users").findOne({ email });   // uses unique email index
    const ok = user && (await bcrypt.compare(password || "", user.passwordHash));
    if (!ok) return res.status(401).json({ error: "Wrong email or password" });

    const payload = { id: user._id.toString(), role: user.role, name: user.name };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "8h" });
    res.json({ token, role: user.role, name: user.name });
  } catch (err) {
    res.status(500).json({ error: dbErrorMessage(err) });
  }
}

module.exports = { register, login };
