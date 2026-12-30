import crypto from "crypto";

const ALGORITHM = "aes-256-gcm";
const ENVELOPE_VERSION = "aes-256-gcm-v1";

export interface EncryptedEnvelope {
  __enc: typeof ENVELOPE_VERSION;
  kid?: string;
  iv: string;
  tag: string;
  ct: string;
}

const DEFAULT_KID = "k1";

function deriveKey(raw: string): Buffer {
  // Aceita chave hexadecimal de 64 chars (32 bytes) ou deriva SHA-256
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, "hex");
  }
  return crypto.createHash("sha256").update(raw, "utf8").digest();
}

function getKeyById(kid: string): Buffer {
  const envMap: Record<string, string | undefined> = {
    k1: process.env.ENCRYPTION_KEY,
    k2: process.env.ENCRYPTION_KEY_V2,
    k3: process.env.ENCRYPTION_KEY_V3,
  };
  const raw = envMap[kid]?.trim();
  if (!raw) {
    throw new Error(
      `Chave de criptografia não configurada para a versão "${kid}".`
    );
  }
  return deriveKey(raw);
}

function getActiveKid(): string {
  return process.env.ENCRYPTION_ACTIVE_KID?.trim() || DEFAULT_KID;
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
  const kid = getActiveKid();
  const key = getKeyById(kid);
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
    kid,
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    ct: encrypted.toString("base64"),
  };
}

export function decryptJson<T = unknown>(envelope: EncryptedEnvelope): T {
  const kid = envelope.kid || DEFAULT_KID;
  const key = getKeyById(kid);
  const iv = Buffer.from(envelope.iv, "base64");
  const tag = Buffer.from(envelope.tag, "base64");
  const ct = Buffer.from(envelope.ct, "base64");
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);
  const decrypted = Buffer.concat([decipher.update(ct), decipher.final()]);
  return JSON.parse(decrypted.toString("utf8")) as T;
}
