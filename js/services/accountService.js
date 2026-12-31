/**
 * Firebase-ready local account service.
 *
 * All user data is stored as structured JSON in localStorage under STORAGE_KEY.
 * To migrate to Firebase Auth / Firestore later, replace the readStore/writeStore
 * helpers (or add sync hooks) while keeping the public API identical.
 *
 * Security notes:
 * - Plaintext passwords are NEVER stored.
 * - Each user gets a random 16-byte salt (hex) and a SHA-256 hash of `${salt}:${password}`.
 * - `isTeacher` is always initialized to `false` on registration and is never writable
 *   from the client UI (intended to be promoted from backend / Firebase console).
 */
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
import { db } from "./firebaseConfig.js";

const STORAGE_KEY = "ict_learning_users_v1";
const SESSION_KEY = "ict_learning_session_uid_v1";

/**
 * Pure-JS SHA-256 fallback used only when crypto.subtle is unavailable
 * (for example on non-HTTPS origins or file://).
 */
function sha256Fallback(ascii) {
  function rightRotate(value, amount) {
    return (value >>> amount) | (value << (32 - amount));
  }

  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let result = "";

  const words = [];
  const asciiBitLength = ascii.length * 8;

  let hash = (sha256Fallback.h = sha256Fallback.h || []);
  const k = (sha256Fallback.k = sha256Fallback.k || []);
  let primeCounter = k.length;

  const isComposite = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) {
        isComposite[i] = candidate;
      }
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  ascii += "\x80";
  while ((ascii.length % 64) - 56) ascii += "\x00";
  for (let i = 0; i < ascii.length; i++) {
    const j = ascii.charCodeAt(i);
    if (j >> 8) return "";
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);
    hash = hash.slice(0, 8);

    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];

      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));

      hash = [(temp1 + temp2) | 0].concat(hash);
      hash[4] = (hash[4] + temp1) | 0;
    }

    for (let i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? "0" : "") + b.toString(16);
    }
  }
  return result;
}

function bytesToHex(bytes) {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function generateSaltHex(length = 16) {
  if (globalThis.crypto?.getRandomValues) {
    const arr = new Uint8Array(length);
    globalThis.crypto.getRandomValues(arr);
    return bytesToHex(arr);
  }
  let fallback = "";
  for (let i = 0; i < length; i++) {
    fallback += Math.floor(Math.random() * 256)
      .toString(16)
      .padStart(2, "0");
  }
  return fallback;
}

function generateUid() {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return `user_${Date.now()}_${generateSaltHex(6)}`;
}

async function hashPassword(password, salt) {
  const input = `${salt}:${password}`;
  if (globalThis.crypto?.subtle) {
    const encoded = new TextEncoder().encode(input);
    const buffer = await globalThis.crypto.subtle.digest("SHA-256", encoded);
    return bytesToHex(new Uint8Array(buffer));
  }
  const utf8Bytes = new TextEncoder().encode(input);
  let binary = "";
  for (const byte of utf8Bytes) {
    binary += String.fromCharCode(byte);
  }
  return sha256Fallback(binary);
}

function normalizeUsername(username) {
  return String(username || "").trim().toLowerCase();
}

function readStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeStore(usersMap) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(usersMap));
}

function sanitizePublicUser(user) {
  if (!user) return null;
  const { passwordHash, passwordSalt, ...safe } = user;
  return {
    ...safe,
    history: Array.isArray(user.history) ? [...user.history] : [],
    favorites: Array.isArray(user.favorites) ? [...user.favorites] : []
  };
}

/**
 * Returns the currently logged-in user (sanitized, without hash/salt), or null.
 */
export function getCurrentUser() {
  const uid = localStorage.getItem(SESSION_KEY);
  if (!uid) return null;
  const store = readStore();
  const user = store[uid];
  if (!user) {
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
  return sanitizePublicUser(user);
}

/**
 * Register a new local account.
 * Returns { ok: true, user } or { ok: false, errorCode }.
 */
export async function registerUser({ username, displayName, password }) {
  const cleanUsername = String(username || "").trim();
  const cleanDisplayName = String(displayName || "").trim();
  const cleanPassword = String(password || "");
  const usernameKey = normalizeUsername(cleanUsername);

  if (!usernameKey || !cleanDisplayName || !cleanPassword) {
    return { ok: false, errorCode: "MISSING_FIELDS" };
  }
  if (cleanPassword.length < 4) {
    return { ok: false, errorCode: "PASSWORD_TOO_SHORT" };
  }

  const store = readStore();
  let exists = Object.values(store).some(
    (u) => normalizeUsername(u.username) === usernameKey
  );

  // Check Firestore for duplicate username as well
  try {
    const q = query(
      collection(db, "users"),
      where("usernameLower", "==", usernameKey)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      exists = true;
    }
  } catch (err) {
    console.warn("Firestore username check failed, using local check:", err);
  }

  if (exists) {
    return { ok: false, errorCode: "USERNAME_EXISTS" };
  }

  const uid = generateUid();
  const now = new Date().toISOString();
  const passwordSalt = generateSaltHex(16);
  const passwordHash = await hashPassword(cleanPassword, passwordSalt);

  // Firebase-ready JSON document shape
  const userRecord = {
    uid,
    username: cleanUsername,
    usernameLower: usernameKey,
    displayName: cleanDisplayName,
    passwordHash,
    passwordSalt,
    hashAlgo: "SHA-256",
    isTeacher: false, // Always false on registration; backend/admin verifies later
    createdAt: now,
    updatedAt: now,
    history: [],
    favorites: []
  };

  try {
    await setDoc(doc(db, "users", userRecord.uid), userRecord);
  } catch (err) {
    console.error("Failed to create user in Firestore:", err);
  }

  store[uid] = userRecord;
  writeStore(store);
  localStorage.setItem(SESSION_KEY, uid);

  return { ok: true, user: sanitizePublicUser(userRecord) };
}

/**
 * Login by hashing the provided password with the user's stored salt and comparing hashes.
 * Queries Firestore first and falls back to localStorage cache if offline.
 * Returns { ok: true, user } or { ok: false, errorCode }.
 */
export async function loginUser({ username, password }) {
  const usernameKey = normalizeUsername(username);
  const cleanPassword = String(password || "");

  if (!usernameKey || !cleanPassword) {
    return { ok: false, errorCode: "MISSING_FIELDS" };
  }

  const store = readStore();
  let user = null;

  try {
    const q = query(
      collection(db, "users"),
      where("usernameLower", "==", usernameKey)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      user = snap.docs[0].data();
    }
  } catch (err) {
    console.warn("Firestore login lookup failed, falling back to local cache:", err);
  }

  if (!user) {
    user = Object.values(store).find(
      (u) => normalizeUsername(u.username) === usernameKey
    ) || null;
  }

  if (!user) {
    return { ok: false, errorCode: "INVALID_CREDENTIALS" };
  }

  const computedHash = await hashPassword(cleanPassword, user.passwordSalt);
  if (computedHash !== user.passwordHash) {
    return { ok: false, errorCode: "INVALID_CREDENTIALS" };
  }

  // Sync latest cloud user data into local cache
  store[user.uid] = user;
  writeStore(store);
  localStorage.setItem(SESSION_KEY, user.uid);
  return { ok: true, user: sanitizePublicUser(user) };
}

/**
 * Refresh the currently logged-in user from Firestore (picks up isTeacher promotions,
 * history, and favorites synced from other devices).
 */
export async function refreshCurrentUser() {
  const uid = localStorage.getItem(SESSION_KEY);
  if (!uid) return null;

  try {
    const snap = await getDoc(doc(db, "users", uid));
    if (snap.exists()) {
      const cloudUser = snap.data();
      const store = readStore();
      store[uid] = cloudUser;
      writeStore(store);
      return sanitizePublicUser(cloudUser);
    }
  } catch (err) {
    console.warn("Firestore user refresh failed, using local cache:", err);
  }
  return getCurrentUser();
}

function syncUserFields(uid, partial) {
  updateDoc(doc(db, "users", uid), partial).catch((err) => {
    console.warn("Firestore user update failed:", err);
  });
}

export function logoutUser() {
  localStorage.removeItem(SESSION_KEY);
}

/**
 * Record an attempted question for the logged-in user (no-op if logged out).
 */
export function recordAttempt({ questionId, isCorrect, selectedOptionIds, mode }) {
  const uid = localStorage.getItem(SESSION_KEY);
  if (!uid) return null;

  const store = readStore();
  const user = store[uid];
  if (!user) return null;

  const now = new Date().toISOString();
  const history = Array.isArray(user.history) ? user.history : [];
  const existingIdx = history.findIndex((item) => item.questionId === questionId);

  if (existingIdx >= 0) {
    const prev = history[existingIdx];
    const updated = {
      ...prev,
      isCorrect: Boolean(isCorrect),
      selectedOptionIds: [...(selectedOptionIds || [])],
      mode,
      answeredAt: now,
      attempts: (prev.attempts || 1) + 1
    };
    history.splice(existingIdx, 1);
    history.unshift(updated);
  } else {
    history.unshift({
      questionId,
      isCorrect: Boolean(isCorrect),
      selectedOptionIds: [...(selectedOptionIds || [])],
      mode,
      answeredAt: now,
      attempts: 1
    });
  }

  user.history = history;
  user.updatedAt = now;
  store[uid] = user;
  writeStore(store);
  syncUserFields(uid, { history, updatedAt: now });

  return sanitizePublicUser(user);
}

export function removeHistoryItem(questionId) {
  const uid = localStorage.getItem(SESSION_KEY);
  if (!uid) return null;

  const store = readStore();
  const user = store[uid];
  if (!user) return null;

  const now = new Date().toISOString();
  user.history = (user.history || []).filter((item) => item.questionId !== questionId);
  user.updatedAt = now;
  store[uid] = user;
  writeStore(store);
  syncUserFields(uid, { history: user.history, updatedAt: now });

  return sanitizePublicUser(user);
}

export function clearHistory() {
  const uid = localStorage.getItem(SESSION_KEY);
  if (!uid) return null;

  const store = readStore();
  const user = store[uid];
  if (!user) return null;

  const now = new Date().toISOString();
  user.history = [];
  user.updatedAt = now;
  store[uid] = user;
  writeStore(store);
  syncUserFields(uid, { history: [], updatedAt: now });

  return sanitizePublicUser(user);
}

export function toggleFavorite(questionId) {
  const uid = localStorage.getItem(SESSION_KEY);
  if (!uid) return null;

  const store = readStore();
  const user = store[uid];
  if (!user) return null;

  const favorites = Array.isArray(user.favorites) ? [...user.favorites] : [];
  const idx = favorites.indexOf(questionId);
  if (idx >= 0) {
    favorites.splice(idx, 1);
  } else {
    favorites.unshift(questionId);
  }

  const now = new Date().toISOString();
  user.favorites = favorites;
  user.updatedAt = now;
  store[uid] = user;
  writeStore(store);
  syncUserFields(uid, { favorites, updatedAt: now });

  return sanitizePublicUser(user);
}

export function isFavorite(user, questionId) {
  return Boolean(user && Array.isArray(user.favorites) && user.favorites.includes(questionId));
}

/**
 * Returns the full Firebase-ready JSON object for the current user (including
 * passwordHash/passwordSalt/hashAlgo and isTeacher: false for backend migration).
 */
export function exportCurrentUserJson() {
  const uid = localStorage.getItem(SESSION_KEY);
  if (!uid) return null;
  const store = readStore();
  const user = store[uid];
  if (!user) return null;
  return JSON.stringify(
    {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      source: "ict-learning-platform-local",
      user
    },
    null,
    2
  );
}
