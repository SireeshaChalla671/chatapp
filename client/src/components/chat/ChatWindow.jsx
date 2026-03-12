import { useState, useRef, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { useSocket } from "../../context/SocketContext";
import { useMessages } from "../../hooks/useMessages";
import { useTyping } from "../../hooks/useTyping";
import MessageBubble from "./MessageBubble";
import { Send, Info, ArrowDown, Loader2, Users } from "lucide-react";

export default function ChatWindow({ room }) {
  const { user } = useAuth();
  const { isOnline } = useSocket();
  const { messages, loading, hasMore, typingUsers, sendMessage, deleteMessage, loadMore, bottomRef } = useMessages(room?._id);
  const { startTyping, stopTyping } = useTyping(room?._id);
  const [input, setInput] = useState("");
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const messagesContainerRef = useRef(null);

  const getRoomName = () => {
    if (room.type === "group") return room.name;
    const other = room.members?.find((m) => m.user?._id !== user._id);
    return other?.user?.username || "Unknown";
  };

  const getRoomAvatar = () => {
    if (room.type === "group") return room.avatar;
    const other = room.members?.find((m) => m.user?._id !== user._id);
    return other?.user?.avatar;
  };

  const getOtherUserId = () => {
    if (room.type === "group") return null;
    const other = room.members?.find((m) => m.user?._id !== user._id);
    return other?.user?._id;
  };

  const otherId = getOtherUserId();
  const online = room.type === "direct" && isOnline(otherId);

  const handleSend = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    sendMessage(input);
    setInput("");
    stopTyping();
  };

  const handleInput = (e) => {
    setInput(e.target.value);
    if (e.target.value) startTyping();
    else stopTyping();
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend(e);
    }
  };

  useEffect(() => {
    const container = messagesContainerRef.current;
    if (!container) return;
    const onScroll = () => {
      const distFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
      setShowScrollBtn(distFromBottom > 200);
    };
    container.addEventListener("scroll", onScroll);
    return () => container.removeEventListener("scroll", onScroll);
  }, []);

  const scrollToBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="flex-1 flex flex-col bg-dark-900 h-full">
      <div className="px-6 py-4 bg-dark-800 border-b border-dark-600 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <div className="relative">
            <img
              src={getRoomAvatar()}
              alt={getRoomName()}
              className="w-10 h-10 rounded-full bg-dark-600 object-cover"
            />
            {room.type === "direct" && online && (
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-dark-800" />
            )}
          </div>
          <div>
            <p className="font-semibold">{getRoomName()}</p>
            <p className="text-xs text-dark-300">
              {room.type === "group"
                ? `${room.members?.length} members`
                : online ? "Online" : "Offline"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {room.type === "group" && (
            <button className="btn-ghost" title="Members">
              <Users size={18} />
            </button>
          )}
          <button className="btn-ghost" title="Info">
            <Info size={18} />
          </button>
        </div>
      </div>

      <div ref={messagesContainerRef} className="flex-1 overflow-y-auto p-4 space-y-3">
        {hasMore && (
          <div className="flex justify-center">
            <button
              onClick={loadMore}
              disabled={loading}
              className="text-xs text-primary-400 hover:text-primary-300 flex items-center gap-2 py-2 px-4 rounded-full bg-dark-800 hover:bg-dark-700 transition-colors"
            >
              {loading ? <Loader2 size={12} className="animate-spin" /> : null}
              Load older messages
            </button>
          </div>
        )}

        {loading && messages.length === 0 && (
          <div className="flex justify-center items-center h-32">
            <Loader2 size={24} className="animate-spin text-dark-300" />
          </div>
        )}

        {messages.length === 0 && !loading && (
          <div className="flex flex-col items-center justify-center h-full text-center py-16">
            <div className="w-16 h-16 bg-dark-700 rounded-2xl flex items-center justify-center mb-4">
              <img src={getRoomAvatar()} alt="" className="w-12 h-12 rounded-xl object-cover" />
            </div>
            <p className="text-white font-medium">{getRoomName()}</p>
            <p className="text-dark-300 text-sm mt-1">
              Start the conversation by sending a message below
            </p>
          </div>
        )}

        {messages.map((msg) => (
          <MessageBubble key={msg._id} message={msg} onDelete={deleteMessage} />
        ))}

        {typingUsers.length > 0 && (
          <div className="flex items-center gap-2">
            <div className="flex gap-1 px-4 py-3 bg-dark-700 rounded-2xl rounded-tl-sm">
              <span className="w-2 h-2 bg-dark-300 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
              <span className="w-2 h-2 bg-dark-300 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
              <span className="w-2 h-2 bg-dark-300 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
            </div>
            <span className="text-xs text-dark-300">
              {typingUsers.map((u) => u.username).join(", ")} {typingUsers.length > 1 ? "are" : "is"} typing...
            </span>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {showScrollBtn && (
        <button
          onClick={scrollToBottom}
          className="absolute bottom-24 right-6 p-2 bg-primary-600 hover:bg-primary-700 rounded-full shadow-lg transition-all"
        >
          <ArrowDown size={16} />
        </button>
      )}

      <div className="p-4 bg-dark-800 border-t border-dark-600">
        <form onSubmit={handleSend} className="flex items-end gap-3">
          <textarea
            className="flex-1 input-base resize-none min-h-[44px] max-h-32 py-3 text-sm"
            placeholder={`Message ${getRoomName()}...`}
            value={input}
            onChange={handleInput}
            onKeyDown={handleKeyDown}
            rows={1}
            onInput={(e) => {
              e.target.style.height = "auto";
              e.target.style.height = Math.min(e.target.scrollHeight, 128) + "px";
            }}
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="flex-shrink-0 w-11 h-11 bg-primary-600 hover:bg-primary-700 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl flex items-center justify-center transition-all active:scale-95"
          >
            <Send size={18} />
          </button>
        </form>
        <p className="text-xs text-dark-400 mt-2 ml-1">
          Press <kbd className="bg-dark-600 px-1 rounded text-dark-300">Enter</kbd> to send,{" "}
          <kbd className="bg-dark-600 px-1 rounded text-dark-300">Shift+Enter</kbd> for new line
        </p>
      </div>
    </div>
  );
}