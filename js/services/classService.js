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

function sortByCreatedDesc(list) {
  return [...list].sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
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
  return { ok: true };
}

export function joinClassByPin({ pin, user }) {
  if (!user) {
    return { ok: false, errorCode: "NOT_LOGGED_IN" };
  }
  const cleanPin = String(pin || "").replace(/\s+/g, "").trim();
  if (!/^\d{6}$/.test(cleanPin)) {
    return { ok: false, errorCode: "INVALID_PIN" };
  }

  const store = readStore();
  const cls = Object.values(store).find((c) => c.pin === cleanPin);
  if (!cls) {
    return { ok: false, errorCode: "PIN_NOT_FOUND" };
  }

  if (cls.teacherUid === user.uid) {
    return { ok: true, classData: cls, alreadyMember: true };
  }

  const members = Array.isArray(cls.memberUids) ? [...cls.memberUids] : [];
  if (members.includes(user.uid)) {
    return { ok: true, classData: cls, alreadyMember: true };
  }

  members.push(user.uid);
  cls.memberUids = members;
  cls.updatedAt = new Date().toISOString();
  store[cls.classId] = cls;
  writeStore(store);
  return { ok: true, classData: cls, alreadyMember: false };
}

export function leaveClass({ classId, userUid }) {
  const store = readStore();
  const cls = store[classId];
  if (!cls) return { ok: false, errorCode: "NOT_FOUND" };

  cls.memberUids = (cls.memberUids || []).filter((uid) => uid !== userUid);
  cls.updatedAt = new Date().toISOString();
  store[classId] = cls;
  writeStore(store);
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
  return { ok: true, classData: cls, assignment };
}

export function deleteAssignment({ classId, teacherUid, assignmentId }) {
  const store = readStore();
  const cls = store[classId];
  if (!cls || cls.teacherUid !== teacherUid) {
    return { ok: false, errorCode: "FORBIDDEN" };
  }

  cls.assignments = (cls.assignments || []).filter((a) => a.assignmentId !== assignmentId);
  cls.updatedAt = new Date().toISOString();
  store[classId] = cls;
  writeStore(store);
  return { ok: true, classData: cls };
}
