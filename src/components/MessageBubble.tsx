import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useChatStore, type ChatMessage } from "@/store/chatStore";
import { CheckCheck, AlertTriangle, Loader2, X, Lock, LockOpen } from "lucide-react";
import { decryptMessage } from "@/lib/crypto";

const springTransition = { type: "spring" as const, duration: 0.4, bounce: 0 };

function VerificationIcon({ status }: { status: ChatMessage["verificationStatus"] }) {
  switch (status) {
    case "sending":
      return <Loader2 className="w-3.5 h-3.5 text-muted-foreground animate-spin" />;
    case "verified":
      return <CheckCheck className="w-3.5 h-3.5 text-primary" />;
    case "tampered":
    case "failed":
      return <AlertTriangle className="w-3.5 h-3.5 text-destructive" />;
  }
}

function SecurityDetailModal({ message, onClose }: { message: ChatMessage; onClose: () => void }) {
  const [decrypted, setDecrypted] = useState<string | null>(null);
  const { users, currentUserIndex } = useChatStore();
  const currentUser = users[currentUserIndex];

  const handleDecrypt = async () => {
    if (message.ciphertext && message.targetUser === currentUser.username) {
      try {
        const plain = await decryptMessage(message.ciphertext, currentUser.encryptionKeys.privateKey);
        setDecrypted(plain);
      } catch {
        setDecrypted("[Gagal dekripsi]");
      }
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={springTransition}
      >
        <div className="absolute inset-0 bg-background/80 backdrop-blur-sm" onClick={onClose} />
        <motion.div
          className="relative w-full max-w-lg mx-4 bg-card rounded-2xl shadow-surface overflow-hidden"
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          transition={springTransition}
        >
          <div className="flex items-center justify-between p-4 shadow-surface">
            <h3 className="text-sm font-medium">Detail Kriptografi</h3>
            <button onClick={onClose} className="p-1 rounded-lg hover:bg-accent transition-colors">
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
          </div>
          <div className="p-4 space-y-4 max-h-[70vh] overflow-y-auto">
            {/* Status */}
            <div className="flex items-center gap-2">
              <VerificationIcon status={message.verificationStatus} />
              <span className={`text-sm font-medium ${
                message.verificationStatus === "verified" ? "text-primary" : "text-destructive"
              }`}>
                {message.verificationStatus === "verified" ? "Pesan Terverifikasi" :
                 message.verificationStatus === "tampered" ? "Pesan Telah Diubah!" :
                 "Verifikasi Gagal"}
              </span>
            </div>

            {/* Checks */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <span className={message.hashMatch ? "text-primary" : "text-destructive"}>
                  {message.hashMatch ? "✅" : "❌"}
                </span>
                <span className="text-muted-foreground">Integritas Hash (SHA-256)</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className={message.signatureValid ? "text-primary" : "text-destructive"}>
                  {message.signatureValid ? "✅" : "❌"}
                </span>
                <span className="text-muted-foreground">Tanda Tangan Digital (RSA)</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span>{message.isEncrypted ? "🔒" : "🔓"}</span>
                <span className="text-muted-foreground">
                  {message.isEncrypted ? "Terenkripsi (RSA-OAEP)" : "Tidak Terenkripsi"}
                </span>
              </div>
            </div>

            {/* Hash */}
            <div>
              <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-1">Hash SHA-256</p>
              <p className="text-xs font-mono text-foreground bg-accent p-2 rounded-lg break-all">{message.hash}</p>
            </div>

            {/* Signature */}
            <div>
              <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-1">Tanda Tangan Digital</p>
              <p className="text-xs font-mono text-foreground bg-accent p-2 rounded-lg break-all">
                {message.signature.substring(0, 64)}...
              </p>
            </div>

            {/* Encrypted content */}
            {message.isEncrypted && (
              <div>
                <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-1">Ciphertext</p>
                <p className="text-xs font-mono text-foreground bg-accent p-2 rounded-lg break-all">
                  {message.ciphertext?.substring(0, 100)}...
                </p>
                {message.targetUser === currentUser.username && (
                  <button
                    onClick={handleDecrypt}
                    className="mt-2 px-3 py-1.5 text-xs font-mono bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity"
                  >
                    Dekripsi Pesan
                  </button>
                )}
                {decrypted && (
                  <div className="mt-2">
                    <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-1">Plaintext</p>
                    <p className="text-sm text-foreground bg-accent p-2 rounded-lg">{decrypted}</p>
                  </div>
                )}
              </div>
            )}

            {/* Timestamp */}
            <div>
              <p className="text-xs font-mono text-muted-foreground uppercase tracking-widest mb-1">Timestamp</p>
              <p className="text-xs font-mono text-foreground font-tnum">{message.timestamp}</p>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

export function MessageBubble({ message, isSent }: { message: ChatMessage; isSent: boolean }) {
  const [showDetail, setShowDetail] = useState(false);
  const [hovered, setHovered] = useState(false);
  const { users, currentUserIndex } = useChatStore();
  const currentUser = users[currentUserIndex];
  const [decryptedText, setDecryptedText] = useState<string | null>(null);

  const canDecrypt = message.isEncrypted && message.targetUser === currentUser.username;

  const handleAutoDecrypt = async () => {
    if (canDecrypt && message.ciphertext && !decryptedText) {
      try {
        const plain = await decryptMessage(message.ciphertext, currentUser.encryptionKeys.privateKey);
        setDecryptedText(plain);
      } catch {
        setDecryptedText(null);
      }
    }
  };

  // Auto-decrypt for target user
  if (canDecrypt && !decryptedText) {
    handleAutoDecrypt();
  }

  const displayText = isSent
    ? message.originalMessage
    : canDecrypt && decryptedText
    ? decryptedText
    : message.displayMessage;

  const isCipherVisible = message.isEncrypted && !isSent && !canDecrypt;

  const time = new Date(message.timestamp).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <>
      <div
        className={`flex ${isSent ? "justify-end" : "justify-start"} group`}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <div className={`max-w-[70%] ${isSent ? "items-end" : "items-start"} flex flex-col gap-1`}>
          {!isSent && (
            <span className="text-xs font-mono text-muted-foreground uppercase tracking-widest px-1">
              {message.sender}
            </span>
          )}
          <div
            className={`px-3.5 py-2.5 ${
              isSent
                ? "bg-bubble-sent rounded-2xl rounded-br-sm"
                : message.verificationStatus === "tampered" || message.verificationStatus === "failed"
                ? "bg-destructive/10 rounded-2xl rounded-bl-sm border border-destructive/30"
                : "bg-bubble-received rounded-2xl rounded-bl-sm"
            }`}
          >
            {message.isEncrypted && (
              <div className="flex items-center gap-1 mb-1">
                <Lock className="w-3 h-3 text-primary" />
                <span className="text-[10px] font-mono text-primary uppercase tracking-widest">
                  {isSent ? `Terenkripsi untuk ${message.targetUser}` : canDecrypt ? "Didekripsi" : "Terenkripsi"}
                </span>
              </div>
            )}
            <p className={`text-sm leading-relaxed ${isCipherVisible ? "font-mono text-xs break-all text-muted-foreground" : ""}`}>
              {isCipherVisible ? displayText.substring(0, 120) + "..." : displayText}
            </p>
            {message.verificationStatus === "tampered" && (
              <p className="text-xs text-destructive mt-1 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                Pesan mungkin telah diubah selama transmisi
              </p>
            )}
          </div>
          <div className={`flex items-center gap-2 px-1 transition-opacity ${hovered ? "opacity-100" : "opacity-50"}`}>
            <span className="text-[10px] font-mono text-muted-foreground font-tnum">{time}</span>
            <button onClick={() => setShowDetail(true)} className="hover:opacity-80 transition-opacity">
              <VerificationIcon status={message.verificationStatus} />
            </button>
          </div>
        </div>
      </div>

      {showDetail && <SecurityDetailModal message={message} onClose={() => setShowDetail(false)} />}
    </>
  );
}
