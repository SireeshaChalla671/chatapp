import { useState } from "react";
import Sidebar from "../components/chat/Sidebar";
import ChatWindow from "../components/chat/ChatWindow";
import { MessageCircle } from "lucide-react";

export default function ChatPage() {
  const [activeRoom, setActiveRoom] = useState(null);

  return (
    <div className="h-screen flex overflow-hidden bg-dark-900 relative">
      <Sidebar activeRoomId={activeRoom?._id} onRoomSelect={setActiveRoom} />

      {activeRoom ? (
        <ChatWindow room={activeRoom} />
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center bg-dark-900 text-dark-300">
          <div className="text-center">
            <div className="w-24 h-24 bg-dark-800 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-2xl">
              <MessageCircle size={40} className="text-primary-500" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">ChatApp</h2>
            <p className="text-dark-300 max-w-xs text-center">
              Select a conversation from the sidebar or start a new one to begin chatting
            </p>
            <div className="mt-8 flex items-center gap-6 text-sm text-dark-400">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-green-500 rounded-full" />
                End-to-end messaging
              </div>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-primary-500 rounded-full" />
                Real-time sync
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}