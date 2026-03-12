import { useState, useEffect, useCallback, useRef } from "react";
import api from "../utils/api";
import { getSocket } from "../utils/socket";

export const useMessages = (roomId) => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [typingUsers, setTypingUsers] = useState([]);
  const bottomRef = useRef(null);

  const fetchMessages = useCallback(
    async (pageNum = 1) => {
      if (!roomId) return;
      setLoading(true);
      try {
        const { data } = await api.get(`/messages/${roomId}?page=${pageNum}&limit=50`);
        if (pageNum === 1) {
          setMessages(data.messages);
        } else {
          setMessages((prev) => [...data.messages, ...prev]);
        }
        setHasMore(data.pagination.hasMore);
      } catch (err) {
        console.error("Failed to fetch messages:", err);
      } finally {
        setLoading(false);
      }
    },
    [roomId]
  );

  useEffect(() => {
    if (!roomId) return;
    setMessages([]);
    setPage(1);
    setTypingUsers([]);
    fetchMessages(1);
  }, [roomId, fetchMessages]);

  useEffect(() => {
    if (page === 1) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, page]);

  useEffect(() => {
    if (!roomId) return;
    const socket = getSocket();
    if (!socket) return;

    const onNewMessage = (message) => {
      if (message.room === roomId || message.room?._id === roomId) {
        setMessages((prev) => [...prev, message]);
        setTypingUsers((prev) =>
          prev.filter((u) => u.userId !== message.sender._id)
        );
      }
    };

    const onMessageDeleted = ({ messageId, roomId: deletedRoomId }) => {
      console.log("🗑️ Message deleted:", messageId, deletedRoomId, roomId);
      if (deletedRoomId === roomId) {
        setMessages((prev) => prev.filter((m) => m._id !== messageId));
      }
    };

    const onTypingStart = ({ userId, username, roomId: rid }) => {
      if (rid === roomId) {
        setTypingUsers((prev) => {
          if (prev.find((u) => u.userId === userId)) return prev;
          return [...prev, { userId, username }];
        });
      }
    };

    const onTypingStop = ({ userId, roomId: rid }) => {
      if (rid === roomId) {
        setTypingUsers((prev) => prev.filter((u) => u.userId !== userId));
      }
    };

    socket.on("message:new", onNewMessage);
    socket.on("message:deleted", onMessageDeleted);
    socket.on("typing:start", onTypingStart);
    socket.on("typing:stop", onTypingStop);

    return () => {
      socket.off("message:new", onNewMessage);
      socket.off("message:deleted", onMessageDeleted);
      socket.off("typing:start", onTypingStart);
      socket.off("typing:stop", onTypingStop);
    };
  }, [roomId]);

  const sendMessage = useCallback(
    (content) => {
      const socket = getSocket();
      if (!socket || !roomId || !content.trim()) return;
      socket.emit("message:send", { roomId, content: content.trim() });
    },
    [roomId]
  );

  const deleteMessage = useCallback(
    (messageId) => {
      const socket = getSocket();
      if (!socket) return;
      console.log("🗑️ Deleting message:", messageId, "in room:", roomId);
      socket.emit("message:delete", { messageId, roomId });
    },
    [roomId]
  );

  const loadMore = useCallback(() => {
    const nextPage = page + 1;
    setPage(nextPage);
    fetchMessages(nextPage);
  }, [page, fetchMessages]);

  return {
    messages,
    loading,
    hasMore,
    typingUsers,
    sendMessage,
    deleteMessage,
    loadMore,
    bottomRef,
  };
};