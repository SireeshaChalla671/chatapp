const Message = require("../models/Message.model");
const Room = require("../models/Room.model");
const User = require("../models/User.model");

const onlineUsers = new Map();

const initSocket = (io) => {
  io.on("connection", async (socket) => {
    const userId = socket.user._id.toString();
    console.log(`🔌 User connected: ${socket.user.username} (${socket.id})`);

    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }
    onlineUsers.get(userId).add(socket.id);

    await User.findByIdAndUpdate(userId, { status: "online" });
    io.emit("user:status", { userId, status: "online" });
    socket.emit("users:online", Array.from(onlineUsers.keys()));

    socket.on("rooms:join", async () => {
      try {
        const rooms = await Room.find({ "members.user": userId }).select("_id");
        rooms.forEach((room) => {
          socket.join(room._id.toString());
        });
        socket.emit("rooms:joined", rooms.map((r) => r._id.toString()));
      } catch (err) {
        socket.emit("error", { message: "Failed to join rooms" });
      }
    });

    socket.on("room:join", async (roomId) => {
      try {
        const room = await Room.findOne({
          _id: roomId,
          "members.user": userId,
        });
        if (room) {
          socket.join(roomId);
          socket.emit("room:joined", roomId);
        } else {
          socket.emit("error", { message: "Not authorized to join this room" });
        }
      } catch (err) {
        socket.emit("error", { message: "Failed to join room" });
      }
    });

    socket.on("message:send", async ({ roomId, content, type = "text" }) => {
      try {
        if (!content?.trim() || !roomId) {
          return socket.emit("error", { message: "Invalid message data" });
        }

        const room = await Room.findOne({
          _id: roomId,
          "members.user": userId,
        });

        if (!room) {
          return socket.emit("error", { message: "Not authorized for this room" });
        }

        const message = await Message.create({
          sender: userId,
          room: roomId,
          content: content.trim(),
          type,
        });

        await message.populate("sender", "username avatar status");

        await Room.findByIdAndUpdate(roomId, {
          lastMessage: message._id,
          updatedAt: new Date(),
        });

        io.to(roomId).emit("message:new", message);

        io.to(roomId).emit("room:updated", {
          roomId,
          lastMessage: message,
          updatedAt: new Date(),
        });
      } catch (err) {
        console.error("message:send error:", err);
        socket.emit("error", { message: "Failed to send message" });
      }
    });

    socket.on("typing:start", ({ roomId }) => {
      socket.to(roomId).emit("typing:start", {
        userId,
        username: socket.user.username,
        roomId,
      });
    });

    socket.on("typing:stop", ({ roomId }) => {
      socket.to(roomId).emit("typing:stop", {
        userId,
        roomId,
      });
    });

    socket.on("message:read", async ({ roomId }) => {
      try {
        await Message.updateMany(
          {
            room: roomId,
            "readBy.user": { $ne: userId },
            sender: { $ne: userId },
          },
          { $push: { readBy: { user: userId, readAt: new Date() } } }
        );
        socket.to(roomId).emit("message:read", { roomId, userId });
      } catch (err) {
        console.error("message:read error:", err);
      }
    });

    socket.on("message:delete", async ({ messageId, roomId }) => {
      try {
        const message = await Message.findOne({
          _id: messageId,
          sender: userId,
        });

        if (!message) {
          return socket.emit("error", { message: "Message not found or unauthorized" });
        }

        await message.deleteOne();
        io.to(roomId).emit("message:deleted", { messageId, roomId });
      } catch (err) {
        socket.emit("error", { message: "Failed to delete message" });
      }
    });

    socket.on("disconnect", async () => {
      console.log(`🔌 User disconnected: ${socket.user.username} (${socket.id})`);

      const userSockets = onlineUsers.get(userId);
      if (userSockets) {
        userSockets.delete(socket.id);
        if (userSockets.size === 0) {
          onlineUsers.delete(userId);
          await User.findByIdAndUpdate(userId, {
            status: "offline",
            lastSeen: new Date(),
          });
          io.emit("user:status", { userId, status: "offline" });
        }
      }
    });
  });
};

module.exports = { initSocket };