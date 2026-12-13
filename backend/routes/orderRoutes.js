// routes/orderRoutes.js - only the URL list
const express = require("express");
const { createOrder, rollbackDemo, getMyOrders } = require("../controllers/orderController");
const { requireLogin, requireRole } = require("../middleware/auth");
const { validateOrder } = require("../middleware/validate");

const router = express.Router();

router.post("/", requireLogin, requireRole("customer"), validateOrder, createOrder);   // customer only
router.get("/my", requireLogin, getMyOrders);                              // any logged-in user
router.post("/rollback-demo", requireLogin, rollbackDemo);                 // any logged-in user

module.exports = router;
