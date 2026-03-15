import { create } from "zustand";
import {
  generateKeyPair,
  hashMessage,
  signMessage,
  verifySignature,
  encryptMessage,
  decryptMessage,
  type KeyPairData,
} from "@/lib/crypto";

export interface User {
  username: string;
  signingKeys: KeyPairData;
  encryptionKeys: KeyPairData;
}

export type VerificationStatus = "sending" | "verified" | "failed" | "tampered";

export interface ChatMessage {
  id: string;
  sender: string;
  originalMessage: string;
  displayMessage: string;
  hash: string;
  signature: string;
  ciphertext?: string;
  targetUser?: string;
  verificationStatus: VerificationStatus;
  hashMatch: boolean;
  signatureValid: boolean;
  isEncrypted: boolean;
  timestamp: number;
}

interface ChatState {
  users: User[];
  currentUserIndex: number;
  messages: ChatMessage[];
  selectedChat: string | null;
  maliciousServer: boolean;
  initialized: boolean;
  secretTarget: string;

  initialize: () => Promise<void>;
  switchUser: (index: number) => void;
  sendMessage: (text: string) => Promise<void>;
  setMaliciousServer: (v: boolean) => void;
  setSecretTarget: (target: string) => void;
  setSelectedChat: (chat: string | null) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  users: [],
  currentUserIndex: 0,
  messages: [],
  selectedChat: null,
  maliciousServer: false,
  initialized: false,
  secretTarget: "",

  initialize: async () => {
    if (get().initialized) return;
    const [aliceKeys, bobKeys, charlieKeys] = await Promise.all([
      generateKeyPair(),
      generateKeyPair(),
      generateKeyPair(),
    ]);

    const users: User[] = [
      { username: "Alice", ...aliceKeys },
      { username: "Bob", ...bobKeys },
      { username: "Charlie", ...charlieKeys },
    ];

    set({ users, initialized: true, selectedChat: "Bob" });
  },

  switchUser: (index) => {
    const users = get().users;
    const newUser = users[index];
    // Auto-select first other user as chat target
    const otherUser = users.find((_, i) => i !== index);
    set({ currentUserIndex: index, selectedChat: otherUser?.username ?? null, secretTarget: "" });
  },

  setSelectedChat: (chat) => set({ selectedChat: chat, secretTarget: "" }),
  setMaliciousServer: (v) => set({ maliciousServer: v }),
  setSecretTarget: (target) => set({ secretTarget: target }),

  sendMessage: async (text: string) => {
    const { users, currentUserIndex, maliciousServer, secretTarget, messages } = get();
    const sender = users[currentUserIndex];
    const msgId = crypto.randomUUID();

    // 1. Hash the original message
    const hash = await hashMessage(text);

    // 2. Sign the message with sender's private key
    const signature = await signMessage(text, sender.signingKeys.privateKey);

    // 3. Optionally encrypt for target
    let ciphertext: string | undefined;
    let displayMessage = text;
    const isEncrypted = secretTarget !== "";

    if (isEncrypted && secretTarget) {
      const targetUser = users.find(u => u.username === secretTarget);
      if (targetUser) {
        ciphertext = await encryptMessage(text, targetUser.encryptionKeys.publicKey);
        displayMessage = ciphertext; // Others see ciphertext
      }
    }

    // 4. Simulate server relay (possibly malicious)
    let relayedMessage = displayMessage;
    if (maliciousServer) {
      relayedMessage = displayMessage + " (sus?)";
    }

    // 5. Verify on receiver side
    const messageToVerifyHash = maliciousServer ? relayedMessage : text;
    const receivedHash = await hashMessage(isEncrypted ? text : messageToVerifyHash);
    const hashMatch = hash === receivedHash;

    // 6. Verify signature
    const signatureValid = await verifySignature(
      text,
      signature,
      sender.signingKeys.publicKey
    );

    const verificationStatus: VerificationStatus = 
      !hashMatch ? "tampered" :
      !signatureValid ? "failed" :
      "verified";

    const msg: ChatMessage = {
      id: msgId,
      sender: sender.username,
      originalMessage: text,
      displayMessage: maliciousServer && !isEncrypted ? relayedMessage : displayMessage,
      hash,
      signature,
      ciphertext,
      targetUser: secretTarget || undefined,
      verificationStatus,
      hashMatch,
      signatureValid,
      isEncrypted,
      timestamp: Date.now(),
    };

    set({ messages: [...messages, msg] });
  },
}));
