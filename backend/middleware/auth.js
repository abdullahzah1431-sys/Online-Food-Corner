// middleware/auth.js - ACCESS CONTROL (Feature 7)
// requireLogin: is there a valid token?        -> 401 if not
// requireRole:  does the user have this role?   -> 403 if not
const jwt = require("jsonwebtoken");

function requireLogin(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (err) {
    res.status(401).json({ error: "Please login first" });
  }
}

function requireRole(role) {
  return function checkRole(req, res, next) {
    if (req.user && req.user.role === role) return next();
    res.status(403).json({ error: `Only ${role} can do this` });
  };
}

module.exports = { requireLogin, requireRole };
