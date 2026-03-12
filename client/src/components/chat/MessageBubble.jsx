import { format } from "date-fns";
import { useAuth } from "../../context/AuthContext";
import { Trash2 } from "lucide-react";

export default function MessageBubble({ message, onDelete }) {
  const { user } = useAuth();
  const isSent = message.sender?._id === user._id || message.sender === user._id;

  const senderName = message.sender?.username || "Unknown";
  const senderAvatar = message.sender?.avatar;
  const time = format(new Date(message.createdAt), "HH:mm");

  return (
    <div
      className={`flex items-end gap-2 group ${isSent ? "flex-row-reverse" : "flex-row"}`}
    >
      {!isSent && (
        <img
          src={senderAvatar}
          alt={senderName}
          className="w-8 h-8 rounded-full bg-dark-600 flex-shrink-0 object-cover mb-1"
        />
      )}

      <div className={`flex flex-col ${isSent ? "items-end" : "items-start"} max-w-[70%]`}>
        {!isSent && (
          <span className="text-xs text-dark-300 mb-1 ml-1">{senderName}</span>
        )}

        <div className="relative flex items-end gap-1">
          {isSent && (
            <div className="opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={() => onDelete(message._id)}
                className="p-1 rounded-lg hover:bg-dark-600 text-dark-300 hover:text-red-400 transition-colors"
              >
                <Trash2 size={13} />
              </button>
            </div>
          )}

          <div
            className={`px-4 py-2.5 text-sm leading-relaxed break-words
              ${isSent ? "message-bubble-sent" : "message-bubble-recv"}`}
          >
            {message.content}
            {message.edited && (
              <span className="text-xs opacity-60 ml-1">(edited)</span>
            )}
          </div>
        </div>

        <span className="text-xs text-dark-300 mt-1 mx-1">{time}</span>
      </div>
    </div>
  );
}