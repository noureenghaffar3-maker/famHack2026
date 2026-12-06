const express = require("express");
const { register, login, me, adminRegister } = require("../controllers/authController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/admin/register", adminRegister);
router.get("/me", protect, me);

module.exports = router;
