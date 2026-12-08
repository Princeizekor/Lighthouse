import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

function key() {
  const raw = process.env.KYC_ENCRYPTION_KEY_BASE64;
  const value = raw
    ? Buffer.from(raw, "base64")
    : process.env.NODE_ENV !== "production"
      ? createHash("sha256").update("zekor-local-development-kyc-key").digest()
      : null;
  if (!value || value.length !== 32) throw Object.assign(new Error("KYC_ENCRYPTION_KEY_BASE64 must decode to exactly 32 bytes."), { status: 503 });
  return value;
}

function storageRoot() {
  return path.join(process.cwd(), "private-uploads");
}

export async function storeEncryptedDocument(file) {
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!bytes.length || bytes.length > 5 * 1024 * 1024) throw Object.assign(new Error("Each document must be no larger than 5 MB."), { status: 400 });
  const mime = file.type;
  const isPdf = mime === "application/pdf" && bytes.subarray(0, 5).toString() === "%PDF-";
  const isJpeg = mime === "image/jpeg" && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng = mime === "image/png" && bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  if (!isPdf && !isJpeg && !isPng) throw Object.assign(new Error("Upload a valid PDF, JPEG, or PNG identity document."), { status: 400 });
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), nonce);
  const encrypted = Buffer.concat([cipher.update(bytes), cipher.final()]);
  const payload = Buffer.concat([Buffer.from("ZKY1"), nonce, cipher.getAuthTag(), encrypted]);
  const id = randomBytes(24).toString("hex");
  const directory = storageRoot();
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const filePath = path.join(directory, `${id}.enc`);
  await writeFile(filePath, payload, { mode: 0o600, flag: "wx" });
  return { id, filePath, byteSize: bytes.length, mimeType: mime };
}

export async function readEncryptedDocument(filePath) {
  const root = storageRoot();
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(`${root}${path.sep}`)) throw Object.assign(new Error("Invalid document reference."), { status: 404 });
  const payload = await readFile(resolved);
  if (payload.subarray(0, 4).toString() !== "ZKY1") throw Object.assign(new Error("Document could not be read."), { status: 500 });
  const nonce = payload.subarray(4, 16);
  const tag = payload.subarray(16, 32);
  const encrypted = payload.subarray(32);
  const decipher = createDecipheriv("aes-256-gcm", key(), nonce);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(encrypted), decipher.final()]);
}
