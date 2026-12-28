import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const ENVELOPE_VERSION = "aes-256-gcm-v1";

export interface EncryptedEnvelope {
  __enc: typeof ENVELOPE_VERSION;
  iv: string;
  tag: string;
  ct: string;
}

function getKey(): Buffer {
  const raw = process.env.ENCRYPTION_KEY?.trim();
  if (!raw) {
    throw new Error("ENCRYPTION_KEY não configurada no servidor.");
  }
  // Aceita chave hexadecimal de 64 chars (32 bytes) ou deriva SHA-256
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, "hex");
  }
  return crypto.createHash("sha256").update(raw, "utf8").digest();
}

export function isEncryptedEnvelope(value: unknown): value is EncryptedEnvelope {
  if (!value || typeof value !== "object") return false;
  const obj = value as Record<string, unknown>;
  return (
    obj.__enc === ENVELOPE_VERSION &&
    typeof obj.iv === "string" &&
    typeof obj.tag === "string" &&
    typeof obj.ct === "string"
  );
}

export function encryptJson(payload: unknown): EncryptedEnvelope {
  const key = getKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const plaintext = JSON.stringify(payload);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return {
    __enc: ENVELOPE_VERSION,
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    ct: encrypted.toString("base64"),
  };
}

export function decryptJson<T = unknown>(envelope: EncryptedEnvelope): T {
  const key = getKey();
  const iv = Buffer.from(envelope.iv, "base64");
  const tag = Buffer.from(envelope.tag, "base64");
  const ct = Buffer.from(envelope.ct, "base64");
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(ct), decipher.final()]);
  return JSON.parse(decrypted.toString("utf8")) as T;
}
