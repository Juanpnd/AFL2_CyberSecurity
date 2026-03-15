// Crypto utilities using Web Crypto API
// Implements: SHA-256 hashing, RSA digital signatures, RSA-OAEP encryption

export interface KeyPairData {
  publicKey: CryptoKey;
  privateKey: CryptoKey;
  publicKeyPem: string;
}

// Generate RSA key pair for signing and encryption
export async function generateKeyPair(): Promise<{
  signingKeys: KeyPairData;
  encryptionKeys: KeyPairData;
}> {
  const [signingPair, encryptionPair] = await Promise.all([
    crypto.subtle.generateKey(
      { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
      true,
      ["sign", "verify"]
    ),
    crypto.subtle.generateKey(
      { name: "RSA-OAEP", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
      true,
      ["encrypt", "decrypt"]
    ),
  ]);

  const [sigPubPem, encPubPem] = await Promise.all([
    exportPublicKey(signingPair.publicKey),
    exportPublicKey(encryptionPair.publicKey),
  ]);

  return {
    signingKeys: { publicKey: signingPair.publicKey, privateKey: signingPair.privateKey, publicKeyPem: sigPubPem },
    encryptionKeys: { publicKey: encryptionPair.publicKey, privateKey: encryptionPair.privateKey, publicKeyPem: encPubPem },
  };
}

async function exportPublicKey(key: CryptoKey): Promise<string> {
  const exported = await crypto.subtle.exportKey("spki", key);
  return arrayBufferToBase64(exported);
}

// SHA-256 hash
export async function hashMessage(message: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(message);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return arrayBufferToHex(hashBuffer);
}

// Digital signature
export async function signMessage(message: string, privateKey: CryptoKey): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(message);
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", privateKey, data);
  return arrayBufferToBase64(signature);
}

export async function verifySignature(message: string, signature: string, publicKey: CryptoKey): Promise<boolean> {
  const encoder = new TextEncoder();
  const data = encoder.encode(message);
  const sigBuffer = base64ToArrayBuffer(signature);
  return crypto.subtle.verify("RSASSA-PKCS1-v1_5", publicKey, sigBuffer, data);
}

// RSA-OAEP encryption (for short messages; splits into chunks for longer ones)
export async function encryptMessage(message: string, publicKey: CryptoKey): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(message);
  // RSA-OAEP with 2048-bit key and SHA-256 can encrypt max 190 bytes
  const maxChunk = 190;
  const chunks: ArrayBuffer[] = [];
  for (let i = 0; i < data.length; i += maxChunk) {
    const chunk = data.slice(i, i + maxChunk);
    const encrypted = await crypto.subtle.encrypt({ name: "RSA-OAEP" }, publicKey, chunk);
    chunks.push(encrypted);
  }
  return chunks.map(c => arrayBufferToBase64(c)).join(".");
}

export async function decryptMessage(ciphertext: string, privateKey: CryptoKey): Promise<string> {
  const parts = ciphertext.split(".");
  const decoder = new TextDecoder();
  let result = "";
  for (const part of parts) {
    const encrypted = base64ToArrayBuffer(part);
    const decrypted = await crypto.subtle.decrypt({ name: "RSA-OAEP" }, privateKey, encrypted);
    result += decoder.decode(decrypted);
  }
  return result;
}

// Helpers
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  bytes.forEach(b => binary += String.fromCharCode(b));
  return btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function arrayBufferToHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  return Array.from(bytes).map(b => b.toString(16).padStart(2, "0")).join("");
}
