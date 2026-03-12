import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { getSocket } from "../utils/socket";
import { useAuth } from "./AuthContext";

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    if (user) {
      const s = getSocket();
      setSocket(s);

      if (s) {
        s.on("users:online", (users) => setOnlineUsers(users));
        s.on("user:status", ({ userId, status }) => {
          setOnlineUsers((prev) =>
            status === "online"
              ? [...new Set([...prev, userId])]
              : prev.filter((id) => id !== userId)
          );
        });
      }

      return () => {
        if (s) {
          s.off("users:online");
          s.off("user:status");
        }
      };
    }
  }, [user]);

  const isOnline = useCallback(
    (userId) => onlineUsers.includes(userId?.toString()),
    [onlineUsers]
  );

  return (
    <SocketContext.Provider value={{ socket, onlineUsers, isOnline }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error("useSocket must be used within SocketProvider");
  return ctx;
};