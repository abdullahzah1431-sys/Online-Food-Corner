// routes/authRoutes.js - only the URL list
const express = require("express");
const { register, login } = require("../controllers/authController");
const { validateLogin, validateRegister } = require("../middleware/validate");

const router = express.Router();

router.post("/register", validateRegister, register);   // input checked first, then saved
router.post("/login", validateLogin, login);              // input checked first, then looked up

module.exports = router;
