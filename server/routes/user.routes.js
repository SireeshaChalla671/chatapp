const express = require("express");
const router = express.Router();
const { searchUsers, getUserById, updateProfile } = require("../controllers/user.controller");
const { protect } = require("../middleware/auth.middleware");

router.use(protect);
router.get("/search", searchUsers);
router.get("/:userId", getUserById);
router.patch("/profile", updateProfile);

module.exports = router;