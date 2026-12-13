// controllers/reportController.js - AGGREGATION (Feature 4) for the admin dashboard
const { getDB } = require("../config/db");
const { dbErrorMessage } = require("../middleware/errorHandler");

const NOT_CANCELLED = { $match: { status: { $ne: "cancelled" } } };
const LINE_REVENUE = { $multiply: ["$items.qty", "$items.price"] };

// Top 10 items by revenue: $match -> $unwind -> $group -> $sort -> $limit -> $lookup
function topItemsPipeline() {
  return [
    NOT_CANCELLED,
    { $unwind: "$items" },
    { $group: { _id: "$items.itemId", qtySold: { $sum: "$items.qty" }, revenue: { $sum: LINE_REVENUE } } },
    { $sort: { revenue: -1 } },
    { $limit: 10 },
    { $lookup: { from: "menuItems", localField: "_id", foreignField: "_id", as: "item" } },
    { $unwind: "$item" },
    { $project: { _id: 0, name: "$item.name", restaurant: "$item.restaurant", qtySold: 1, revenue: 1 } },
  ];
}

// Revenue per category: needs $lookup to get each item's category
function revenueByCategoryPipeline() {
  return [
    NOT_CANCELLED,
    { $unwind: "$items" },
    { $lookup: { from: "menuItems", localField: "items.itemId", foreignField: "_id", as: "m" } },
    { $unwind: "$m" },
    { $group: { _id: "$m.category", revenue: { $sum: LINE_REVENUE }, orders: { $sum: 1 } } },
    { $sort: { revenue: -1 } },
  ];
}

// Number of orders and total amount per status
function ordersByStatusPipeline() {
  return [
    { $group: { _id: "$status", count: { $sum: 1 }, totalAmount: { $sum: "$total" } } },
    { $sort: { count: -1 } },
  ];
}

// GET /api/admin/reports (admin)
async function getReports(req, res) {
  try {
    const orders = getDB().collection("orders");
    const [topItems, byCategory, byStatus] = await Promise.all([
      orders.aggregate(topItemsPipeline()).toArray(),
      orders.aggregate(revenueByCategoryPipeline()).toArray(),
      orders.aggregate(ordersByStatusPipeline()).toArray(),
    ]);
    res.json({ topItems, byCategory, byStatus });
  } catch (err) {
    res.status(500).json({ error: dbErrorMessage(err) });
  }
}

module.exports = { getReports };
