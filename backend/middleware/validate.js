// middleware/validate.js - checks login / register / new-user input on the SERVER
// before anything reaches MongoDB. A wrong input gets a 400 with a clear message.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NAME_PATTERN = /^[A-Za-z][A-Za-z0-9 .'-]*$/;
const ROLES = ["admin", "customer"];

function checkEmail(email, errors) {
  if (!email) errors.email = "Email is required";
  else if (email.length > 100) errors.email = "Email is too long (max 100 characters)";
  else if (!EMAIL_PATTERN.test(email)) errors.email = "Email is not valid (example: ali@food.com)";
}

function checkPassword(password, errors) {
  if (!password) errors.password = "Password is required";
  else if (password.length < 6) errors.password = "Password must be at least 6 characters";
  else if (password.length > 50) errors.password = "Password is too long (max 50 characters)";
}

function checkName(name, errors) {
  if (!name) errors.name = "Name is required";
  else if (name.length < 2 || name.length > 50) errors.name = "Name must be 2 to 50 characters";
  else if (!NAME_PATTERN.test(name)) errors.name = "Name must start with a letter and use only letters, numbers, spaces or . ' -";
}

// Clean up the input once, so controllers always get trimmed text and a lower-case email
function normalize(body) {
  return {
    ...body,
    name: typeof body.name === "string" ? body.name.trim() : "",
    email: typeof body.email === "string" ? body.email.trim().toLowerCase() : "",
    password: typeof body.password === "string" ? body.password : "",
  };
}

// Sends 400 with every problem at once, or passes the cleaned body on
function finish(req, res, next, body, errors) {
  const messages = Object.values(errors);
  if (messages.length) return res.status(400).json({ error: messages.join(". "), fields: errors });
  req.body = body;
  next();
}

function validateLogin(req, res, next) {
  const body = normalize(req.body || {});
  const errors = {};
  checkEmail(body.email, errors);
  if (!body.password) errors.password = "Password is required";   // no length rule here: just "is it there"
  finish(req, res, next, body, errors);
}

function validateRegister(req, res, next) {
  const body = normalize(req.body || {});
  const errors = {};
  checkName(body.name, errors);
  checkEmail(body.email, errors);
  checkPassword(body.password, errors);
  finish(req, res, next, body, errors);
}

function validateNewUser(req, res, next) {
  const body = normalize(req.body || {});
  const errors = {};
  checkName(body.name, errors);
  checkEmail(body.email, errors);
  checkPassword(body.password, errors);
  if (!ROLES.includes(body.role)) errors.role = "Role must be admin or customer";
  finish(req, res, next, body, errors);
}

// Cart: 1 to 20 lines, each with a 24-character item id and a whole-number qty from 1 to 20
function validateOrder(req, res, next) {
  const items = Array.isArray(req.body && req.body.items) ? req.body.items : [];
  const errors = {};
  if (!items.length) errors.items = "Cart is empty";
  else if (items.length > 20) errors.items = "Too many different items (max 20)";
  else if (items.some((l) => !/^[a-f0-9]{24}$/i.test(String(l.itemId)))) errors.items = "Cart has an invalid item id";
  else if (items.some((l) => !Number.isInteger(Number(l.qty)) || l.qty < 1 || l.qty > 20)) errors.items = "Quantity must be a whole number from 1 to 20";
  finish(req, res, next, { items }, errors);
}

module.exports = { validateLogin, validateRegister, validateNewUser, validateOrder };
