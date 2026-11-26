// Per-note password helpers.
// Passwords are never stored. Each note keeps its own random salt and a
// PBKDF2-SHA256 hash, so two notes with the same password look different.

export const MIN_PASSWORD_LENGTH = 4;
const ITERATIONS = 150000;

function toBase64(bytes) {
  return btoa(String.fromCharCode(...bytes));
}

function fromBase64(text) {
  return Uint8Array.from(atob(text), char => char.charCodeAt(0));
}

async function derive(password, saltBytes) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: saltBytes, iterations: ITERATIONS, hash: "SHA-256" },
    key,
    256
  );
  return toBase64(new Uint8Array(bits));
}

function sameText(a, b) {
  if (a.length !== b.length) return false;
  let difference = 0;
  for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return difference === 0;
}

export function isNoteLocked(note) {
  return Boolean(note?.passwordHash);
}

// Returns { passwordHash, passwordSalt } for a new password.
export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { passwordHash: await derive(password, salt), passwordSalt: toBase64(salt) };
}

// `lock` is anything with passwordHash and passwordSalt (a note or the editor's lock).
export async function verifyPassword(password, lock) {
  if (!lock?.passwordHash) return true;
  const hash = await derive(password, fromBase64(lock.passwordSalt));
  return sameText(hash, lock.passwordHash);
}

// Returns an error message, or "" when the new password is acceptable.
export function validateNewPassword(password, confirm) {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (password !== confirm) return "The two passwords don't match.";
  return "";
}
