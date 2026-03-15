import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { useChatStore } from "@/store/chatStore";
import { MessageBubble } from "@/components/MessageBubble";
import { Send, Lock, LockOpen, ShieldCheck } from "lucide-react";

const springTransition = { type: "spring" as const, duration: 0.4, bounce: 0 };

export function ChatPanel() {
  const { users, currentUserIndex, messages, selectedChat, secretTarget, setSecretTarget, sendMessage } = useChatStore();
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const currentUser = users[currentUserIndex];

  const filteredMessages = messages.filter(
    (m) =>
      (m.sender === currentUser?.username && (!selectedChat || m.targetUser === selectedChat || (!m.targetUser && true))) ||
      (m.sender === selectedChat)
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || sending) return;
    setSending(true);
    await sendMessage(input.trim());
    setInput("");
    setSending(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!selectedChat) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background">
        <div className="text-center">
          <ShieldCheck className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground text-sm">Pilih kontak untuk memulai percakapan aman</p>
        </div>
      </div>
    );
  }

  const otherUsers = users.filter(u => u.username !== currentUser?.username);

  return (
    <div className="flex-1 flex flex-col bg-background">
      {/* Header */}
      <div className="h-14 px-6 flex items-center justify-between shadow-surface flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-sm font-medium text-secondary-foreground">
            {selectedChat[0]}
          </div>
          <div>
            <p className="text-sm font-medium tracking-tight">{selectedChat}</p>
            <p className="text-[10px] font-mono text-primary uppercase tracking-widest flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" /> End-to-end terverifikasi
            </p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {filteredMessages.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <p className="text-sm text-muted-foreground">Belum ada pesan. Mulai percakapan!</p>
          </div>
        )}
        {filteredMessages.map((msg) => (
          <MessageBubble
            key={msg.id}
            message={msg}
            isSent={msg.sender === currentUser?.username}
          />
        ))}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 shadow-surface">
        {/* Secret target toggle */}
        <div className="flex items-center gap-2 mb-2">
          <button
            onClick={() => setSecretTarget(secretTarget ? "" : selectedChat)}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono transition-all ${
              secretTarget
                ? "bg-primary/15 text-primary"
                : "bg-accent text-muted-foreground hover:text-foreground"
            }`}
          >
            {secretTarget ? <Lock className="w-3 h-3" /> : <LockOpen className="w-3 h-3" />}
            {secretTarget ? `Terenkripsi untuk ${secretTarget}` : "Enkripsi pesan"}
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex-1 shadow-surface rounded-xl px-4 py-3 focus-within:shadow-surface-focus transition-shadow">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ketik pesan..."
              className="w-full bg-transparent outline-none text-sm text-foreground placeholder:text-muted-foreground"
            />
          </div>
          <motion.button
            onClick={handleSend}
            disabled={!input.trim() || sending}
            whileTap={{ scale: 0.95 }}
            transition={springTransition}
            className="p-3 rounded-xl bg-primary text-primary-foreground shadow-surface hover:shadow-surface-hover transition-shadow disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4" />
          </motion.button>
        </div>
      </div>
    </div>
  );
}
