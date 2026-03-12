const Room = require("../models/Room.model");
const User = require("../models/User.model");

const getRooms = async (req, res) => {
  try {
    const rooms = await Room.find({ "members.user": req.user._id })
      .populate("members.user", "username avatar status lastSeen")
      .populate({
        path: "lastMessage",
        populate: { path: "sender", select: "username" },
      })
      .sort({ updatedAt: -1 });

    res.json({ rooms });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const createDirectRoom = async (req, res) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ message: "User ID is required" });
    }

    if (userId === req.user._id.toString()) {
      return res.status(400).json({ message: "Cannot create room with yourself" });
    }

    const targetUser = await User.findById(userId);
    if (!targetUser) {
      return res.status(404).json({ message: "User not found" });
    }

    const existingRoom = await Room.findOne({
      type: "direct",
      "members.user": { $all: [req.user._id, userId] },
      $expr: { $eq: [{ $size: "$members" }, 2] },
    }).populate("members.user", "username avatar status lastSeen");

    if (existingRoom) {
      return res.json({ room: existingRoom, existing: true });
    }

    const room = await Room.create({
      type: "direct",
      members: [
        { user: req.user._id, role: "admin" },
        { user: userId, role: "admin" },
      ],
    });

    await room.populate("members.user", "username avatar status lastSeen");

    await User.updateMany(
      { _id: { $in: [req.user._id, userId] } },
      { $addToSet: { rooms: room._id } }
    );

    res.status(201).json({ room, existing: false });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const createGroupRoom = async (req, res) => {
  try {
    const { name, memberIds, description } = req.body;

    if (!name?.trim()) {
      return res.status(400).json({ message: "Group name is required" });
    }

    if (!memberIds || memberIds.length < 1) {
      return res.status(400).json({ message: "At least one other member required" });
    }

    const allMemberIds = [...new Set([req.user._id.toString(), ...memberIds])];

    const members = allMemberIds.map((id) => ({
      user: id,
      role: id === req.user._id.toString() ? "admin" : "member",
    }));

    const room = await Room.create({
      name: name.trim(),
      type: "group",
      members,
      description: description || "",
      avatar: `https://api.dicebear.com/7.x/identicon/svg?seed=${name}`,
    });

    await room.populate("members.user", "username avatar status");

    await User.updateMany(
      { _id: { $in: allMemberIds } },
      { $addToSet: { rooms: room._id } }
    );

    res.status(201).json({ room });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const getRoomById = async (req, res) => {
  try {
    const room = await Room.findOne({
      _id: req.params.roomId,
      "members.user": req.user._id,
    }).populate("members.user", "username avatar status lastSeen bio");

    if (!room) {
      return res.status(404).json({ message: "Room not found" });
    }

    res.json({ room });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = { getRooms, createDirectRoom, createGroupRoom, getRoomById };