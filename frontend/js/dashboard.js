// js/dashboard.js - admin page logic (dashboard.html): reports, orders, menu items, users
const STATUSES = ["placed", "preparing", "delivered", "cancelled"];

/* ---------------- reports (aggregation results from the backend) ---------------- */
function renderKpis(byStatus) {
  const counts = Object.fromEntries(byStatus.map((s) => [s._id, s.count]));
  const totalOrders = byStatus.reduce((sum, s) => sum + s.count, 0);
  const revenue = byStatus.filter((s) => s._id !== "cancelled").reduce((sum, s) => sum + s.totalAmount, 0);
  $("kRevenue").textContent = formatRs(revenue);
  $("kOrders").textContent = totalOrders.toLocaleString();
  $("kDelivered").textContent = (counts.delivered || 0).toLocaleString();
  $("kCancelled").textContent = (counts.cancelled || 0).toLocaleString();
}

function renderTopItems(topItems) {
  $("topItems").innerHTML = `<table>
    <tr><th>#</th><th>Item</th><th class="num">Sold</th><th class="num">Revenue</th></tr>
    ${topItems.map((t, i) => `<tr>
      <td><span class="rank r${i + 1}">${i + 1}</span></td>
      <td><b>${escapeHtml(t.name)}</b><div class="d">${escapeHtml(t.restaurant)}</div></td>
      <td class="num">${t.qtySold}</td><td class="num"><b>${formatRs(t.revenue)}</b></td></tr>`).join("")}
  </table>`;
}

function renderCategories(byCategory) {
  const max = Math.max(...byCategory.map((c) => c.revenue), 1);
  $("byCategory").innerHTML = byCategory.map((c) => `
    <div class="bar-row">
      <div class="bar-head"><span>${ICONS[c._id] || ""} ${escapeHtml(c._id)}</span><b>${formatRs(c.revenue)}</b></div>
      <div class="bar"><div style="width:${((c.revenue / max) * 100).toFixed(1)}%"></div></div>
    </div>`).join("");
}

function renderStatusTable(byStatus) {
  $("byStatus").innerHTML = `<table>
    <tr><th>Status</th><th class="num">Orders</th><th class="num">Amount</th></tr>
    ${byStatus.map((s) => `<tr><td><span class="status st-${s._id}">${s._id}</span></td>
      <td class="num">${s.count.toLocaleString()}</td><td class="num">${formatRs(s.totalAmount)}</td></tr>`).join("")}
  </table>`;
}

async function loadReports() {
  try {
    const data = await api.getReports();
    renderKpis(data.byStatus);
    renderTopItems(data.topItems);
    renderCategories(data.byCategory);
    renderStatusTable(data.byStatus);
  } catch (err) {
    showToast(err.message, "err");
  }
}

/* ---------------- recent orders ---------------- */
function statusSelect(order) {
  return `<select class="status-select" data-id="${order._id}">
    ${STATUSES.map((s) => `<option ${s === order.status ? "selected" : ""}>${s}</option>`).join("")}</select>`;
}

async function loadOrders() {
  try {
    const orders = await api.getAllOrders();
    $("adminOrders").innerHTML = `<table>
      <tr><th>Order</th><th>Date</th><th class="num">Total</th><th>Status</th></tr>
      ${orders.map((o) => `<tr><td><code class="id">…${String(o._id).slice(-6)}</code></td>
        <td>${new Date(o.createdAt).toLocaleDateString()}</td><td class="num">${formatRs(o.total)}</td>
        <td>${statusSelect(o)}</td></tr>`).join("")}
    </table>`;
    document.querySelectorAll(".status-select").forEach((sel) =>
      sel.addEventListener("change", () => changeStatus(sel.dataset.id, sel.value)));
  } catch (err) {
    showToast(err.message, "err");
  }
}

async function changeStatus(id, status) {
  try {
    await api.updateOrderStatus(id, status);
    showToast("Order status updated to " + status, "ok");
    loadReports();
  } catch (err) {
    showToast(err.message, "err");
  }
}

/* ---------------- add menu item ---------------- */
async function addMenuItem() {
  try {
    const item = { name: $("nName").value.trim(), category: $("nCat").value, price: $("nPrice").value,
      stock: $("nStock").value, restaurant: $("nRest").value.trim() };
    const data = await api.addMenuItem(item);
    showToast("✅ " + data.message, "ok");
    ["nName", "nPrice", "nStock", "nRest"].forEach((id) => ($(id).value = ""));
  } catch (err) {
    showToast("⛔ " + err.message, "err");
  }
}

/* ---------------- users ---------------- */
async function loadUsers() {
  try {
    const data = await api.getUsers();
    $("userList").innerHTML = `<table>
      <tr><th>Name</th><th>Email</th><th>Role</th></tr>
      ${data.users.map((u) => `<tr><td><b>${escapeHtml(u.name)}</b></td><td>${escapeHtml(u.email)}</td>
        <td><span class="role-pill role-${u.role}">${u.role}</span></td></tr>`).join("")}
    </table><p class="hint" style="text-align:left">Showing the 10 newest of ${data.total} users</p>`;
  } catch (err) {
    showToast(err.message, "err");
  }
}

async function addUser() {
  try {
    const user = { name: $("uName").value.trim(), email: $("uEmail").value.trim(), password: $("uPass").value, role: $("uRole").value };
    const data = await api.createUser(user);
    showToast("✅ " + data.message, "ok");
    ["uName", "uEmail", "uPass"].forEach((id) => ($(id).value = ""));
    loadUsers();
  } catch (err) {
    showToast("⛔ " + err.message, "err");
  }
}

/* ---------------- start ---------------- */
function initDashboard() {
  if (!requireRolePage("admin")) return;
  $("nCat").innerHTML = CATEGORIES.map((c) => `<option>${c}</option>`).join("");
  $("refreshBtn").addEventListener("click", () => { loadReports(); loadOrders(); });
  $("addItemBtn").addEventListener("click", addMenuItem);
  $("addUserBtn").addEventListener("click", addUser);
  loadReports();
  loadOrders();
  loadUsers();
}

initDashboard();
