// js/menu.js - customer page logic (menu.html): browse, cart, order, my orders
const TINTS = { Pizza: "#fff1e6", Burger: "#fef3c7", Biryani: "#fdecd8", Karahi: "#fde4e1", BBQ: "#fbe7dc", Chinese: "#e9f5ec", Drinks: "#e6f0fd", Dessert: "#fbe8f3" };

let currentPage = 1;
let currentCategory = "";
let cart = {};          // { itemId: { id, name, price, stock, qty } }
let shownItems = {};    // items on the current page, by id

/* ---------------- menu ---------------- */
function renderCategoryChips() {
  $("chips").innerHTML = ["", ...CATEGORIES].map((c) =>
    `<button class="chip ${c === currentCategory ? "active" : ""}" data-cat="${c}">${c ? ICONS[c] + " " + c : "🍽️ All"}</button>`).join("");
  document.querySelectorAll(".chip").forEach((chip) =>
    chip.addEventListener("click", () => { currentCategory = chip.dataset.cat; currentPage = 1; renderCategoryChips(); loadMenu(); }));
}

function stockLabel(stock) {
  if (stock <= 0) return ["out", "Sold out"];
  if (stock <= 5) return ["low", `Only ${stock} left`];
  return ["ok", `${stock} in stock`];
}

function foodCard(item) {
  const [cls, text] = stockLabel(item.stock);
  return `
    <div class="food">
      <div class="food-img" style="background:${TINTS[item.category] || "#f3efe9"}">
        <span class="cat">${escapeHtml(item.category)}</span>${ICONS[item.category] || "🍽️"}
      </div>
      <div class="food-body">
        <div class="food-name">${escapeHtml(item.name)}</div>
        <div class="food-rest">📍 ${escapeHtml(item.restaurant)}</div>
        <span class="stock ${cls}" style="align-self:flex-start">${text}</span>
        <div class="food-foot">
          <span class="price">${formatRs(item.price)}</span>
          <button class="add-btn" data-id="${item._id}" ${item.stock <= 0 ? "disabled" : ""}>+</button>
        </div>
      </div>
    </div>`;
}

function renderMenu(data) {
  $("pageInfo").textContent = `${data.total.toLocaleString()} dishes found · 12 per page`;
  $("pagerText").textContent = data.totalPages ? `Page ${data.page} of ${data.totalPages}` : "No results";
  $("prevBtn").disabled = data.page <= 1;
  $("nextBtn").disabled = data.page >= data.totalPages;
  shownItems = Object.fromEntries(data.items.map((i) => [i._id, i]));
  $("menu").innerHTML = data.items.length ? data.items.map(foodCard).join("")
    : `<div class="panel cart-empty" style="grid-column:1/-1"><div>🍽️</div>No dishes match your search.</div>`;
  document.querySelectorAll(".add-btn").forEach((b) => b.addEventListener("click", () => addToCart(b.dataset.id)));
}

async function loadMenu() {
  $("menu").innerHTML = '<div class="skeleton"></div>'.repeat(8);
  const params = { page: currentPage, limit: 12 };
  if (currentCategory) params.category = currentCategory;
  if ($("q").value.trim()) params.q = $("q").value.trim();
  if ($("maxPrice").value) params.maxPrice = $("maxPrice").value;
  try {
    renderMenu(await api.getMenu(params));
  } catch (err) {
    showToast(err.message, "err");
  }
}

/* ---------------- cart ---------------- */
function addToCart(id) {
  const item = shownItems[id];
  const qty = cart[id] ? cart[id].qty : 0;
  if (qty >= item.stock) return showToast("Not enough stock for more of this item", "err");
  cart[id] = { id, name: item.name, price: item.price, stock: item.stock, qty: qty + 1 };
  renderCart();
  showToast(`${item.name} added to cart`, "info");
}

function changeQty(id, delta) {
  if (!cart[id]) return;
  cart[id].qty += delta;
  if (cart[id].qty <= 0) delete cart[id];
  renderCart();
}

function renderCart() {
  const lines = Object.values(cart);
  $("cartCount").textContent = lines.reduce((sum, l) => sum + l.qty, 0);
  $("cartTotal").textContent = formatRs(lines.reduce((sum, l) => sum + l.price * l.qty, 0));
  $("placeBtn").disabled = !lines.length;
  $("cart").innerHTML = lines.length ? lines.map((l) => `
    <div class="cart-line">
      <div><div class="n">${escapeHtml(l.name)}</div><div class="p">${formatRs(l.price)} each</div></div>
      <div class="qty"><button onclick="changeQty('${l.id}',-1)">−</button><b>${l.qty}</b><button onclick="changeQty('${l.id}',1)">+</button></div>
    </div>`).join("") : `<div class="cart-empty"><div>🛍️</div>Your cart is empty</div>`;
}

/* ---------------- orders ---------------- */
async function placeOrder() {
  try {
    const items = Object.values(cart).map((l) => ({ itemId: l.id, qty: l.qty }));
    const data = await api.createOrder(items);
    showToast("✅ " + data.message, "ok");
    cart = {};
    renderCart();
    loadMenu();
    loadMyOrders();
  } catch (err) {
    showToast("⚠️ " + err.message, "err");
  }
}

async function runRollbackDemo() {
  try {
    const d = await api.rollbackDemo();
    showToast(`↩️ ${d.message}. "${d.item}" stock before: ${d.stockBefore}, after: ${d.stockAfter}`, "info");
  } catch (err) {
    showToast(err.message, "err");
  }
}

async function loadMyOrders() {
  try {
    const orders = await api.getMyOrders();
    $("myOrders").innerHTML = orders.length ? orders.slice(0, 6).map((o) => `
      <div class="order-row">
        <div><b>${formatRs(o.total)}</b> · ${o.items.length} item${o.items.length > 1 ? "s" : ""}
          <div class="d">${new Date(o.createdAt).toLocaleString()}</div></div>
        <span class="status st-${o.status}">${o.status}</span>
      </div>`).join("") : `<p class="hint">No orders yet</p>`;
  } catch (err) {
    showToast(err.message, "err");
  }
}

/* ---------------- start ---------------- */
function initMenuPage() {
  if (!requireRolePage("customer")) return;
  renderCategoryChips();
  renderCart();
  loadMenu();
  loadMyOrders();
  $("searchBtn").addEventListener("click", () => { currentPage = 1; loadMenu(); });
  $("prevBtn").addEventListener("click", () => { if (currentPage > 1) { currentPage--; loadMenu(); } });
  $("nextBtn").addEventListener("click", () => { currentPage++; loadMenu(); });
  $("placeBtn").addEventListener("click", placeOrder);
  $("rollbackBtn").addEventListener("click", runRollbackDemo);
  ["q", "maxPrice"].forEach((id) => $(id).addEventListener("keydown", (e) => { if (e.key === "Enter") { currentPage = 1; loadMenu(); } }));
}

initMenuPage();
