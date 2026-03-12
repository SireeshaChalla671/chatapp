import { useState, useEffect, useCallback } from "react";
import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../context/SocketContext";
import api from "../../utils/api";
import toast from "react-hot-toast";
import { formatDistanceToNow } from "date-fns";
import { Search, Plus, LogOut, MessageCircle, Users, X, Loader2 } from "lucide-react";
import { getSocket } from "../../utils/socket";

export default function Sidebar({ activeRoomId, onRoomSelect }) {
  const { user, logout } = useAuth();
  const { isOnline } = useSocket();
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNewChat, setShowNewChat] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const fetchRooms = useCallback(async () => {
    try {
      const { data } = await api.get("/rooms");
      setRooms(data.rooms);
    } catch {
      toast.error("Failed to load rooms");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRooms();
  }, [fetchRooms]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const onRoomUpdated = ({ roomId, lastMessage, updatedAt }) => {
      setRooms((prev) =>
        prev
          .map((r) => r._id === roomId ? { ...r, lastMessage, updatedAt } : r)
          .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      );
    };

    socket.on("room:updated", onRoomUpdated);
    return () => socket.off("room:updated", onRoomUpdated);
  }, []);

  const searchUsers = async (q) => {
    if (!q.trim()) return setSearchResults([]);
    setSearching(true);
    try {
      const { data } = await api.get(`/users/search?q=${q}`);
      setSearchResults(data.users);
    } catch {
      toast.error("Search failed");
    } finally {
      setSearching(false);
    }
  };

  const startDirectChat = async (targetUser) => {
    try {
      const { data } = await api.post("/rooms/direct", { userId: targetUser._id });
      if (!rooms.find((r) => r._id === data.room._id)) {
        setRooms((prev) => [data.room, ...prev]);
      }
      onRoomSelect(data.room);
      setShowNewChat(false);
      setSearchQuery("");
      setSearchResults([]);
    } catch {
      toast.error("Failed to start chat");
    }
  };

  const getRoomName = (room) => {
    if (room.type === "group") return room.name;
    const other = room.members?.find((m) => m.user?._id !== user._id);
    return other?.user?.username || "Unknown";
  };

  const getRoomAvatar = (room) => {
    if (room.type === "group") return room.avatar;
    const other = room.members?.find((m) => m.user?._id !== user._id);
    return other?.user?.avatar;
  };

  const getOtherUserId = (room) => {
    if (room.type === "group") return null;
    const other = room.members?.find((m) => m.user?._id !== user._id);
    return other?.user?._id;
  };

  return (
    <div className="w-80 bg-dark-800 border-r border-dark-600 flex flex-col h-full">
      <div className="p-4 border-b border-dark-600 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative">
            <img
              src={user?.avatar}
              alt={user?.username}
              className="w-10 h-10 rounded-full bg-dark-600 object-cover"
            />
            <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-dark-800" />
          </div>
          <div>
            <p className="font-semibold text-sm">{user?.username}</p>
            <p className="text-xs text-dark-300">Online</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button onClick={() => setShowNewChat(true)} className="btn-ghost" title="New chat">
            <Plus size={18} />
          </button>
          <button onClick={logout} className="btn-ghost" title="Logout">
            <LogOut size={18} />
          </button>
        </div>
      </div>

      {showNewChat && (
        <div className="p-4 border-b border-dark-600 bg-dark-700">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-semibold">New Conversation</span>
            <button
              onClick={() => { setShowNewChat(false); setSearchQuery(""); setSearchResults([]); }}
              className="btn-ghost p-1"
            >
              <X size={16} />
            </button>
          </div>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-300" />
            <input
              autoFocus
              type="text"
              className="input-base pl-9 py-2 text-sm"
              placeholder="Search users..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                searchUsers(e.target.value);
              }}
            />
          </div>
          <div className="mt-2 max-h-48 overflow-y-auto space-y-1">
            {searching && (
              <div className="flex justify-center py-3">
                <Loader2 size={18} className="animate-spin text-dark-300" />
              </div>
            )}
            {searchResults.map((u) => (
              <button
                key={u._id}
                onClick={() => startDirectChat(u)}
                className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-dark-600 transition-colors text-left"
              >
                <div className="relative flex-shrink-0">
                  <img src={u.avatar} alt={u.username} className="w-8 h-8 rounded-full bg-dark-500" />
                  {isOnline(u._id) && (
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-dark-700" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium">{u.username}</p>
                  {u.bio && <p className="text-xs text-dark-300 truncate">{u.bio}</p>}
                </div>
              </button>
            ))}
            {!searching && searchQuery && searchResults.length === 0 && (
              <p className="text-center text-dark-300 text-sm py-3">No users found</p>
            )}
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="flex justify-center items-center h-32">
            <Loader2 size={24} className="animate-spin text-dark-300" />
          </div>
        ) : rooms.length === 0 ? (
          <div className="text-center p-8 text-dark-300">
            <MessageCircle size={40} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">No conversations yet</p>
            <p className="text-xs mt-1">Start a new chat above</p>
          </div>
        ) : (
          rooms.map((room) => {
            const otherId = getOtherUserId(room);
            const online = room.type === "direct" && isOnline(otherId);
            return (
              <button
                key={room._id}
                onClick={() => onRoomSelect(room)}
                className={`w-full flex items-center gap-3 p-4 hover:bg-dark-700 transition-colors text-left border-b border-dark-700/50
                  ${activeRoomId === room._id ? "bg-dark-700 border-l-2 border-l-primary-500" : ""}`}
              >
                <div className="relative flex-shrink-0">
                  <img
                    src={getRoomAvatar(room)}
                    alt={getRoomName(room)}
                    className="w-11 h-11 rounded-full bg-dark-600 object-cover"
                  />
                  {room.type === "group" ? (
                    <span className="absolute bottom-0 right-0 w-4 h-4 bg-dark-500 rounded-full flex items-center justify-center">
                      <Users size={8} />
                    </span>
                  ) : online ? (
                    <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-dark-800" />
                  ) : null}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-sm truncate">{getRoomName(room)}</p>
                    {room.lastMessage && (
                      <span className="text-xs text-dark-300 flex-shrink-0 ml-1">
                        {formatDistanceToNow(new Date(room.updatedAt || room.lastMessage.createdAt), { addSuffix: false })}
                      </span>
                    )}
                  </div>
                  {room.lastMessage && (
                    <p className="text-xs text-dark-300 truncate mt-0.5">
                      {room.lastMessage.sender?.username === user.username ? "You: " : ""}
                      {room.lastMessage.content}
                    </p>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}