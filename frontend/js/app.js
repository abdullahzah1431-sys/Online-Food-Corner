// js/app.js - shared page logic (helpers, login session, header) + the login page
const CATEGORIES = ["Pizza", "Burger", "Biryani", "Karahi", "BBQ", "Chinese", "Drinks", "Dessert"];
const ICONS = { Pizza: "🍕", Burger: "🍔", Biryani: "🍛", Karahi: "🍲", BBQ: "🍢", Chinese: "🥡", Drinks: "🥤", Dessert: "🍰" };

/* ---------------- small helpers ---------------- */
const $ = (id) => document.getElementById(id);
const formatRs = (n) => "Rs " + Number(n || 0).toLocaleString();
const escapeHtml = (s) => String(s ?? "").replace(/[&<>"']/g, (c) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function showToast(text, type = "ok") {
  const toast = document.createElement("div");
  toast.className = "toast " + type;
  toast.textContent = text;
  $("toasts").appendChild(toast);
  setTimeout(() => toast.remove(), 4500);
}

/* ---------------- session (who is logged in) ---------------- */
function saveSession({ token, role, name }) {
  sessionStorage.setItem("token", token);
  sessionStorage.setItem("role", role);
  sessionStorage.setItem("name", name);
}

function getSession() {
  return { token: sessionStorage.getItem("token"), role: sessionStorage.getItem("role"), name: sessionStorage.getItem("name") };
}

function logout() {
  sessionStorage.clear();
  window.location.href = "index.html";
}

function homePageFor(role) {
  return role === "admin" ? "dashboard.html" : "menu.html";
}

// Protects a page: wrong or missing role -> back to login
function requireRolePage(role) {
  const session = getSession();
  if (!session.token || session.role !== role) {
    window.location.href = "index.html";
    return false;
  }
  renderUserBox(session);
  return true;
}

function renderUserBox(session) {
  $("userbox").classList.remove("hidden");
  $("userName").textContent = session.name;
  $("avatar").textContent = session.name.charAt(0).toUpperCase();
  $("rolePill").textContent = session.role;
  $("rolePill").className = "role-pill role-" + session.role;
}

/* ---------------- login page (index.html) ---------------- */
function switchTab(which) {
  $("tabLogin").classList.toggle("active", which === "login");
  $("tabRegister").classList.toggle("active", which === "register");
  $("loginForm").classList.toggle("hidden", which !== "login");
  $("registerForm").classList.toggle("hidden", which !== "register");
}

// Shows the backend's per-field messages under the right inputs.
// fieldMap links a backend field name to an input id, e.g. { email: "rEmail" }
function showFieldErrors(fieldMap, fields = {}) {
  for (const [field, inputId] of Object.entries(fieldMap)) {
    const message = fields[field] || "";
    $(inputId + "Error").textContent = message;
    $(inputId).classList.toggle("has-error", Boolean(message));
  }
}

const LOGIN_FIELDS = { email: "email", password: "password" };
const REGISTER_FIELDS = { name: "rName", email: "rEmail", password: "rPass" };

function fillDemo(email) {
  $("email").value = email;
  $("password").focus();
}

// The page sends exactly what was typed. The BACKEND decides if it is valid.
async function handleLogin(event) {
  event.preventDefault();
  showFieldErrors(LOGIN_FIELDS);
  try {
    const data = await api.login($("email").value, $("password").value);
    saveSession(data);
    window.location.href = homePageFor(data.role);
  } catch (err) {
    showFieldErrors(LOGIN_FIELDS, err.fields);
    showToast(err.message, "err");
  }
}

async function handleRegister(event) {
  event.preventDefault();
  showFieldErrors(REGISTER_FIELDS);
  try {
    const data = await api.register($("rName").value, $("rEmail").value, $("rPass").value);
    showToast(data.message, "ok");
    $("email").value = $("rEmail").value.trim().toLowerCase();
    switchTab("login");
  } catch (err) {
    showFieldErrors(REGISTER_FIELDS, err.fields);
    showToast(err.message, "err");
  }
}

function initLoginPage() {
  const session = getSession();
  if (session.token) window.location.href = homePageFor(session.role);   // already logged in
  $("loginForm").addEventListener("submit", handleLogin);
  $("registerForm").addEventListener("submit", handleRegister);
}
