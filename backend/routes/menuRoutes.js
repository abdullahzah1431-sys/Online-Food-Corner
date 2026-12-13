// routes/menuRoutes.js - only the URL list
const express = require("express");
const { getMenu, addMenuItem } = require("../controllers/menuController");
const { requireLogin, requireRole } = require("../middleware/auth");

const router = express.Router();

router.get("/", getMenu);                                                  // public
router.post("/", requireLogin, requireRole("admin"), addMenuItem);         // admin only

module.exports = router;
