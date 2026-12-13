// js/api.js - ALL fetch calls to the backend live here. Pages never call fetch() directly.
const API_BASE = "/api";

function getToken() {
  return sessionStorage.getItem("token");
}

// One helper for every request: adds the token, sends JSON, turns errors into messages
async function request(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers.Authorization = "Bearer " + token;

  let response;
  try {
    response = await fetch(API_BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch (err) {
    throw new Error("Cannot reach the server. Is npm start running?");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || `Request failed (${response.status})`);
    error.fields = data.fields || {};          // per-field messages from the backend validator
    throw error;
  }
  return data;
}

const api = {
  // auth
  login: (email, password) => request("/auth/login", { method: "POST", body: { email, password } }),
  register: (name, email, password) => request("/auth/register", { method: "POST", body: { name, email, password } }),

  // menu
  getMenu: (params) => request("/menu?" + new URLSearchParams(params)),
  addMenuItem: (item) => request("/menu", { method: "POST", body: item }),

  // orders
  createOrder: (items) => request("/orders", { method: "POST", body: { items } }),
  getMyOrders: () => request("/orders/my"),
  rollbackDemo: () => request("/orders/rollback-demo", { method: "POST" }),

  // admin
  getReports: () => request("/admin/reports"),
  getAllOrders: (page = 1) => request("/admin/orders?page=" + page),
  updateOrderStatus: (id, status) => request(`/admin/orders/${id}/status`, { method: "PATCH", body: { status } }),
  getUsers: () => request("/admin/users"),
  createUser: (user) => request("/admin/users", { method: "POST", body: user }),
};
