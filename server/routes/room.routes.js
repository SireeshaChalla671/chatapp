const express = require("express");
const router = express.Router();
const { getRooms, createDirectRoom, createGroupRoom, getRoomById } = require("../controllers/room.controller");
const { protect } = require("../middleware/auth.middleware");

router.use(protect);
router.get("/", getRooms);
router.post("/direct", createDirectRoom);
router.post("/group", createGroupRoom);
router.get("/:roomId", getRoomById);

module.exports = router;