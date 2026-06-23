const TEXT_LIMIT = 80;
const PASSWORD_MIN_LENGTH = 8;
const HASH_ITERATIONS = 120000;
const HASH_ALGORITHM = "SHA-256";
const DERIVED_KEY_LENGTH = 256;

const encoder = new TextEncoder();

export function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

export function cleanText(value, maxLength = TEXT_LIMIT) {
  return String(value || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

export function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizeEmail(email));
}

export function validatePassword(password) {
  return String(password || "").length >= PASSWORD_MIN_LENGTH;
}

export function assertSafeProfile({ nome, email, senha, turma, escola }, { requirePassword = true } = {}) {
  const cleaned = {
    nome: cleanText(nome),
    email: normalizeEmail(email),
    turma: cleanText(turma, 40),
    escola: cleanText(escola, 80),
  };

  if (cleaned.nome.length < 2) {
    throw new Error("Informe um nome com pelo menos 2 caracteres.");
  }

  if (!validateEmail(cleaned.email)) {
    throw new Error("Informe um email válido.");
  }

  if (requirePassword && !validatePassword(senha)) {
    throw new Error("A senha precisa ter pelo menos 8 caracteres.");
  }

  return cleaned;
}

export function generateId(prefix = "id") {
  const bytes = new Uint8Array(12);
  globalThis.crypto.getRandomValues(bytes);
  const token = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${prefix}_${token}`;
}

export function generateSalt() {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  return bytesToBase64(bytes);
}

export async function hashPassword(password, salt) {
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );

  const bits = await globalThis.crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: encoder.encode(salt),
      iterations: HASH_ITERATIONS,
      hash: HASH_ALGORITHM,
    },
    keyMaterial,
    DERIVED_KEY_LENGTH,
  );

  return bytesToBase64(new Uint8Array(bits));
}

export async function verifyPassword(password, salt, expectedHash) {
  const actualHash = await hashPassword(password, salt);
  return timingSafeEqual(actualHash, expectedHash);
}

function bytesToBase64(bytes) {
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}

function timingSafeEqual(left, right) {
  if (!left || !right || left.length !== right.length) return false;

  let result = 0;
  for (let index = 0; index < left.length; index += 1) {
    result |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return result === 0;
}
