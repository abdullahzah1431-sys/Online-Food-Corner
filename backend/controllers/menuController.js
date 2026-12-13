// controllers/menuController.js - menu list (Large data: pagination + projection) and add item
const { getDB } = require("../config/db");
const { dbErrorMessage } = require("../middleware/errorHandler");

const MENU_FIELDS = { name: 1, price: 1, category: 1, stock: 1, restaurant: 1 };   // PROJECTION

function buildMenuFilter(query) {
  const filter = {};
  if (query.category) filter.category = query.category;                       // uses {category:1}
  if (query.maxPrice) filter.price = { $lte: Number(query.maxPrice) };         // uses {category:1, price:1}
  if (query.q) filter.name = { $regex: String(query.q), $options: "i" };
  return filter;
}

// GET /api/menu?page=1&limit=12&category=Pizza&maxPrice=500&q=zinger
async function getMenu(req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, parseInt(req.query.limit) || 12);
    const filter = buildMenuFilter(req.query);
    const col = getDB().collection("menuItems");

    const [items, total] = await Promise.all([
      col.find(filter, { projection: MENU_FIELDS })
        .sort({ price: 1, _id: 1 })
        .skip((page - 1) * limit)                                              // PAGINATION
        .limit(limit)
        .toArray(),
      col.countDocuments(filter),
    ]);
    res.json({ page, limit, total, totalPages: Math.ceil(total / limit), items });
  } catch (err) {
    res.status(500).json({ error: dbErrorMessage(err) });
  }
}

// POST /api/menu (admin) - the $jsonSchema validator checks the new item
async function addMenuItem(req, res) {
  try {
    const { name, category, price, stock, restaurant } = req.body;
    const item = { name, category, restaurant, price: Number(price), stock: parseInt(stock), version: 1 };
    const result = await getDB().collection("menuItems").insertOne(item);
    res.status(201).json({ message: "Item added", id: result.insertedId });
  } catch (err) {
    res.status(400).json({ error: dbErrorMessage(err) });
  }
}

module.exports = { getMenu, addMenuItem };
