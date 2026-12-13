// controllers/orderController.js
// TRANSACTION (Feature 5): create order + reduce stock together, or neither.
// CONCURRENCY (Feature 6): atomic $inc with a condition (stock >= qty) + version field.
const { ObjectId } = require("mongodb");
const { getDB, client } = require("../config/db");
const { dbErrorMessage } = require("../middleware/errorHandler");

const ORDER_STATUSES = ["placed", "preparing", "delivered", "cancelled"];

// CONCURRENCY: the check (stock >= qty) and the decrease happen in ONE atomic step.
// If two users buy the last plate at the same moment, only one of them can match.
async function reserveItem(itemId, qty, session) {
  const item = await getDB().collection("menuItems").findOneAndUpdate(
    { _id: new ObjectId(itemId), stock: { $gte: qty } },
    { $inc: { stock: -qty, version: 1 } },
    { session, returnDocument: "after" }
  );
  if (!item) throw new Error(`Out of stock: ${itemId}`);      // throwing here causes a ROLLBACK
  return { itemId: item._id, qty, price: item.price };
}

// TRANSACTION: every step uses the same session. Any error -> abort -> nothing is saved.
async function placeOrder(userId, cartItems) {
  const session = client.startSession();
  try {
    let orderId;
    await session.withTransaction(async () => {
      const items = [];
      for (const line of cartItems) items.push(await reserveItem(line.itemId, parseInt(line.qty), session));
      const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);
      const order = { userId: new ObjectId(userId), items, total, status: "placed", createdAt: new Date() };
      const result = await getDB().collection("orders").insertOne(order, { session });
      orderId = result.insertedId;
    });
    return orderId;
  } finally {
    await session.endSession();
  }
}

// POST /api/orders (customer)
async function createOrder(req, res) {
  try {
    const cartItems = req.body.items || [];
    if (!cartItems.length) return res.status(400).json({ error: "Cart is empty" });
    const orderId = await placeOrder(req.user.id, cartItems);
    res.status(201).json({ message: "Order placed (transaction committed)", orderId });
  } catch (err) {
    res.status(409).json({ error: "Transaction rolled back: " + dbErrorMessage(err) });
  }
}

// POST /api/orders/rollback-demo - step 1 works, step 2 breaks the validator (qty 999 > 20)
async function rollbackDemo(req, res) {
  const menu = getDB().collection("menuItems");
  const session = client.startSession();
  try {
    const item = await menu.findOne({ stock: { $gt: 5 } }, { projection: { name: 1, stock: 1 } });
    try {
      await session.withTransaction(async () => {
        await menu.updateOne({ _id: item._id }, { $inc: { stock: -1 } }, { session });
        const bad = { userId: new ObjectId(req.user.id), items: [{ itemId: item._id, qty: 999, price: 1 }],
          total: 1, status: "placed", createdAt: new Date() };
        await getDB().collection("orders").insertOne(bad, { session });
      });
    } catch (txErr) {
      const after = await menu.findOne({ _id: item._id }, { projection: { stock: 1 } });
      return res.json({ message: "Transaction aborted - stock change was rolled back",
        item: item.name, stockBefore: item.stock, stockAfter: after.stock, reason: dbErrorMessage(txErr) });
    }
    res.json({ message: "Unexpected: transaction committed" });
  } catch (err) {
    res.status(500).json({ error: dbErrorMessage(err) });
  } finally {
    await session.endSession();
  }
}

// GET /api/orders/my (logged in) - uses the {userId:1, createdAt:-1} index
async function getMyOrders(req, res) {
  try {
    const orders = await getDB().collection("orders")
      .find({ userId: new ObjectId(req.user.id) }, { projection: { total: 1, status: 1, createdAt: 1, items: 1 } })
      .sort({ createdAt: -1 }).limit(20).toArray();
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: dbErrorMessage(err) });
  }
}

// GET /api/admin/orders?page=1 (admin)
async function listOrders(req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const orders = await getDB().collection("orders")
      .find({}, { projection: { total: 1, status: 1, createdAt: 1 } })
      .sort({ createdAt: -1 }).skip((page - 1) * 15).limit(15).toArray();
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: dbErrorMessage(err) });
  }
}

// PATCH /api/admin/orders/:id/status (admin)
async function updateOrderStatus(req, res) {
  try {
    if (!ORDER_STATUSES.includes(req.body.status)) return res.status(400).json({ error: "Invalid status" });
    const result = await getDB().collection("orders")
      .updateOne({ _id: new ObjectId(req.params.id) }, { $set: { status: req.body.status } });
    if (!result.matchedCount) return res.status(404).json({ error: "Order not found" });
    res.json({ message: "Status updated" });
  } catch (err) {
    res.status(400).json({ error: dbErrorMessage(err) });
  }
}

module.exports = { createOrder, rollbackDemo, getMyOrders, listOrders, updateOrderStatus };
