/**
 * Firebase-ready local class & assignment service.
 *
 * Stored in localStorage under CLASSES_STORAGE_KEY as structured JSON keyed by classId.
 * Designed so swapping readStore/writeStore to Firestore requires no UI changes.
 *
 * Schema:
 * {
 *   [classId]: {
 *     classId: string,
 *     name: string,
 *     pin: string,            // 6-digit Kahoot-style join PIN
 *     teacherUid: string,
 *     teacherName: string,
 *     memberUids: string[],
 *     assignments: [
 *       {
 *         assignmentId: string,
 *         title: string,
 *         questionIds: string[], // fixed ordered sequence
 *         createdAt: string
 *       }
 *     ],
 *     createdAt: string,
 *     updatedAt: string
 *   }
 * }
 */
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  setDoc,
  updateDoc,
  where
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
import { db } from "./firebaseConfig.js";

const CLASSES_STORAGE_KEY = "ict_learning_classes_v1";

function generateId(prefix = "id") {
  if (globalThis.crypto?.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return `${prefix}_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
}

function generateUniquePin(existingStore) {
  const usedPins = new Set(Object.values(existingStore).map((c) => c.pin));
  for (let attempt = 0; attempt < 100; attempt++) {
    const pin = String(Math.floor(100000 + Math.random() * 900000));
    if (!usedPins.has(pin)) return pin;
  }
  return String(Date.now()).slice(-6);
}

function readStore() {
  try {
    const raw = localStorage.getItem(CLASSES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeStore(store) {
  localStorage.setItem(CLASSES_STORAGE_KEY, JSON.stringify(store));
}

function syncClassUpdate(classId, partial) {
  updateDoc(doc(db, "classes", classId), partial).catch((err) => {
    console.warn("Firestore class update failed:", err);
  });
}

function sortByCreatedDesc(list) {
  return [...list].sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
}

/**
 * Pull classes for the logged-in user from Firestore into localStorage cache.
 */
export async function syncClassesForUser(user) {
  if (!user) return [];
  const store = readStore();

  try {
    const queries = [
      query(collection(db, "classes"), where("memberUids", "array-contains", user.uid))
    ];
    if (user.isTeacher) {
      queries.push(
        query(collection(db, "classes"), where("teacherUid", "==", user.uid))
      );
    }

    const snaps = await Promise.all(queries.map((q) => getDocs(q)));
    for (const snap of snaps) {
      snap.forEach((docSnap) => {
        const data = docSnap.data();
        if (data?.classId) {
          store[data.classId] = data;
        }
      });
    }
    writeStore(store);
  } catch (err) {
    console.warn("Firestore classes sync failed, using local cache:", err);
  }

  return getClassesForUser(user);
}

export function getClassById(classId) {
  if (!classId) return null;
  const store = readStore();
  return store[classId] || null;
}

export function getClassesForUser(user) {
  if (!user) return [];
  const store = readStore();
  const all = Object.values(store);

  if (user.isTeacher) {
    return sortByCreatedDesc(
      all.filter((c) => c.teacherUid === user.uid || (c.memberUids || []).includes(user.uid))
    );
  }
  return sortByCreatedDesc(
    all.filter((c) => (c.memberUids || []).includes(user.uid))
  );
}

export function createClass({ name, teacherUser }) {
  if (!teacherUser || !teacherUser.isTeacher) {
    return { ok: false, errorCode: "NOT_TEACHER" };
  }
  const cleanName = String(name || "").trim();
  if (!cleanName) {
    return { ok: false, errorCode: "MISSING_CLASS_NAME" };
  }

  const store = readStore();
  const classId = generateId("cls");
  const pin = generateUniquePin(store);
  const now = new Date().toISOString();

  const record = {
    classId,
    name: cleanName,
    pin,
    teacherUid: teacherUser.uid,
    teacherName: teacherUser.displayName || teacherUser.username,
    memberUids: [],
    assignments: [],
    createdAt: now,
    updatedAt: now
  };

  store[classId] = record;
  writeStore(store);
  setDoc(doc(db, "classes", classId), record).catch((err) => {
    console.warn("Firestore class create failed:", err);
  });
  return { ok: true, classData: record };
}

export function deleteClass({ classId, teacherUid }) {
  const store = readStore();
  const cls = store[classId];
  if (!cls || cls.teacherUid !== teacherUid) {
    return { ok: false, errorCode: "FORBIDDEN" };
  }
  delete store[classId];
  writeStore(store);
  deleteDoc(doc(db, "classes", classId)).catch((err) => {
    console.warn("Firestore class delete failed:", err);
  });
  return { ok: true };
}

export async function joinClassByPin({ pin, user }) {
  if (!user) {
    return { ok: false, errorCode: "NOT_LOGGED_IN" };
  }
  const cleanPin = String(pin || "").replace(/\s+/g, "").trim();
  if (!/^\d{6}$/.test(cleanPin)) {
    return { ok: false, errorCode: "INVALID_PIN" };
  }

  const store = readStore();
  let cls = null;

  // Query Firestore first so students on other devices can join by PIN
  try {
    const q = query(collection(db, "classes"), where("pin", "==", cleanPin));
    const snap = await getDocs(q);
    if (!snap.empty) {
      cls = snap.docs[0].data();
    }
  } catch (err) {
    console.warn("Firestore PIN lookup failed, using local cache:", err);
  }

  if (!cls) {
    cls = Object.values(store).find((c) => c.pin === cleanPin) || null;
  }
  if (!cls) {
    return { ok: false, errorCode: "PIN_NOT_FOUND" };
  }

  if (cls.teacherUid === user.uid) {
    store[cls.classId] = cls;
    writeStore(store);
    return { ok: true, classData: cls, alreadyMember: true };
  }

  const members = Array.isArray(cls.memberUids) ? [...cls.memberUids] : [];
  if (members.includes(user.uid)) {
    store[cls.classId] = cls;
    writeStore(store);
    return { ok: true, classData: cls, alreadyMember: true };
  }

  const now = new Date().toISOString();
  members.push(user.uid);
  cls.memberUids = members;
  cls.updatedAt = now;
  store[cls.classId] = cls;
  writeStore(store);
  syncClassUpdate(cls.classId, { memberUids: members, updatedAt: now });
  return { ok: true, classData: cls, alreadyMember: false };
}

export function leaveClass({ classId, userUid }) {
  const store = readStore();
  const cls = store[classId];
  if (!cls) return { ok: false, errorCode: "NOT_FOUND" };

  const now = new Date().toISOString();
  cls.memberUids = (cls.memberUids || []).filter((uid) => uid !== userUid);
  cls.updatedAt = now;
  store[classId] = cls;
  writeStore(store);
  syncClassUpdate(classId, { memberUids: cls.memberUids, updatedAt: now });
  return { ok: true };
}

export function addAssignment({ classId, teacherUid, title, questionIds }) {
  const store = readStore();
  const cls = store[classId];
  if (!cls || cls.teacherUid !== teacherUid) {
    return { ok: false, errorCode: "FORBIDDEN" };
  }

  const cleanTitle = String(title || "").trim();
  if (!cleanTitle) {
    return { ok: false, errorCode: "MISSING_TITLE" };
  }

  const cleanIds = Array.isArray(questionIds) ? questionIds.filter(Boolean) : [];
  if (cleanIds.length === 0) {
    return { ok: false, errorCode: "NO_QUESTIONS" };
  }

  const now = new Date().toISOString();
  const assignment = {
    assignmentId: generateId("asg"),
    title: cleanTitle,
    questionIds: cleanIds,
    createdAt: now
  };

  cls.assignments = [assignment, ...(cls.assignments || [])];
  cls.updatedAt = now;
  store[classId] = cls;
  writeStore(store);
  syncClassUpdate(classId, { assignments: cls.assignments, updatedAt: now });
  return { ok: true, classData: cls, assignment };
}

export function deleteAssignment({ classId, teacherUid, assignmentId }) {
  const store = readStore();
  const cls = store[classId];
  if (!cls || cls.teacherUid !== teacherUid) {
    return { ok: false, errorCode: "FORBIDDEN" };
  }

  const now = new Date().toISOString();
  cls.assignments = (cls.assignments || []).filter((a) => a.assignmentId !== assignmentId);
  cls.updatedAt = now;
  store[classId] = cls;
  writeStore(store);
  syncClassUpdate(classId, { assignments: cls.assignments, updatedAt: now });
  return { ok: true, classData: cls };
}
