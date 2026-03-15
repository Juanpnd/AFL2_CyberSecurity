import { useChatStore } from "@/store/chatStore";
import { Shield, ShieldAlert, ShieldCheck, Users } from "lucide-react";

export function ChatSidebar() {
  const { users, currentUserIndex, switchUser, selectedChat, setSelectedChat, maliciousServer, setMaliciousServer } = useChatStore();
  const currentUser = users[currentUserIndex];
  const otherUsers = users.filter((_, i) => i !== currentUserIndex);

  return (
    <div className="w-[280px] flex-shrink-0 bg-sidebar flex flex-col shadow-surface">
      {/* Current user selector */}
      <div className="p-4 shadow-surface">
        <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-2">Masuk sebagai</p>
        <div className="flex gap-2">
          {users.map((u, i) => (
            <button
              key={u.username}
              onClick={() => switchUser(i)}
              className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                i === currentUserIndex
                  ? "bg-primary text-primary-foreground"
                  : "bg-accent text-accent-foreground hover:bg-secondary"
              }`}
            >
              {u.username}
            </button>
          ))}
        </div>
      </div>

      {/* Malicious server toggle */}
      <div className="px-4 py-3 shadow-surface">
        <button
          onClick={() => setMaliciousServer(!maliciousServer)}
          className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-mono transition-all ${
            maliciousServer
              ? "bg-destructive/15 text-destructive"
              : "bg-accent text-muted-foreground hover:text-foreground"
          }`}
        >
          {maliciousServer ? <ShieldAlert className="w-4 h-4" /> : <Shield className="w-4 h-4" />}
          <span>Server {maliciousServer ? "Berbahaya" : "Normal"}</span>
        </button>
      </div>

      {/* Chat list */}
      <div className="flex-1 overflow-y-auto p-2">
        <p className="px-2 py-2 text-xs font-mono text-muted-foreground uppercase tracking-widest">Obrolan</p>
        {otherUsers.map((u) => (
          <button
            key={u.username}
            onClick={() => setSelectedChat(u.username)}
            className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-left transition-all ${
              selectedChat === u.username
                ? "bg-accent text-foreground"
                : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
            }`}
          >
            <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center text-sm font-medium text-secondary-foreground">
              {u.username[0]}
            </div>
            <div>
              <p className="text-sm font-medium">{u.username}</p>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-primary" /> Terverifikasi
              </p>
            </div>
          </button>
        ))}
      </div>

      {/* Info */}
      <div className="p-4 shadow-surface">
        <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
          <Users className="w-3 h-3" />
          <span>{users.length} pengguna terhubung</span>
        </div>
      </div>
    </div>
  );
}
