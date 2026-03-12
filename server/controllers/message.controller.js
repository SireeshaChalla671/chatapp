const Message = require("../models/Message.model");
const Room = require("../models/Room.model");

const getMessages = async (req, res) => {
  try {
    const { roomId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const room = await Room.findOne({
      _id: roomId,
      "members.user": req.user._id,
    });

    if (!room) {
      return res.status(403).json({ message: "Access denied to this room" });
    }

    const messages = await Message.find({ room: roomId })
      .populate("sender", "username avatar status")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const total = await Message.countDocuments({ room: roomId });

    res.json({
      messages: messages.reverse(),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
        hasMore: skip + messages.length < total,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const sendMessage = async (req, res) => {
  try {
    const { roomId } = req.params;
    const { content, type = "text" } = req.body;

    if (!content?.trim()) {
      return res.status(400).json({ message: "Message content is required" });
    }

    const room = await Room.findOne({
      _id: roomId,
      "members.user": req.user._id,
    });

    if (!room) {
      return res.status(403).json({ message: "Access denied to this room" });
    }

    const message = await Message.create({
      sender: req.user._id,
      room: roomId,
      content: content.trim(),
      type,
    });

    await message.populate("sender", "username avatar status");
    await Room.findByIdAndUpdate(roomId, { lastMessage: message._id });

    res.status(201).json({ message });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const deleteMessage = async (req, res) => {
  try {
    const message = await Message.findById(req.params.messageId);

    if (!message) {
      return res.status(404).json({ message: "Message not found" });
    }

    if (message.sender.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not authorized to delete this message" });
    }

    await message.deleteOne();
    res.json({ message: "Message deleted", messageId: req.params.messageId });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = { getMessages, sendMessage, deleteMessage };