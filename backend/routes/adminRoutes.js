// routes/adminRoutes.js - only the URL list. Every route here is admin only.
const express = require("express");
const { getReports } = require("../controllers/reportController");
const { listOrders, updateOrderStatus } = require("../controllers/orderController");
const { listUsers, createUser } = require("../controllers/userController");
const { requireLogin, requireRole } = require("../middleware/auth");
const { validateNewUser } = require("../middleware/validate");

const router = express.Router();
router.use(requireLogin, requireRole("admin"));

router.get("/reports", getReports);
router.get("/orders", listOrders);
router.patch("/orders/:id/status", updateOrderStatus);
router.get("/users", listUsers);
router.post("/users", validateNewUser, createUser);

module.exports = router;
