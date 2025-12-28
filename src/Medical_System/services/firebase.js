import { initializeApp, getApps } from "firebase/app";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { getDatabase, ref, set, get, child, onValue, update, push } from "firebase/database";
import { getStorage, ref as sRef, uploadBytes, getDownloadURL } from "firebase/storage";
import { firebaseConfig } from "./firebaseConfig";

let appInstance = null;

export const initFirebase = () => {
  if (!getApps().length) {
    appInstance = initializeApp(firebaseConfig);
  }
  return appInstance;
};

export const db = (() => {
  initFirebase();
  return getDatabase();
})();

export const storage = (() => {
  initFirebase();
  return getStorage();
})();

export const auth = (() => {
  initFirebase();
  return getAuth();
})();

const BASE_PATH = "Medical_system"; // store everything under this root

export const userKeyFromEmail = (email) =>
  (email || "").toLowerCase().replace(/[^a-z0-9]/g, "_");

export const writeBasicInfo = async (email, data) => {
  const key = userKeyFromEmail(email);
  if (!key) throw new Error("Email is required to save data");
  await set(ref(db, `${BASE_PATH}/users/${key}/basic`), data);
  return key;
};

// Update specific fields in basic profile without overwriting the whole object
export const updateBasicInfo = async (email, patch) => {
  const key = userKeyFromEmail(email);
  if (!key) throw new Error("Email is required to update data");
  await update(ref(db, `${BASE_PATH}/users/${key}/basic`), patch);
  return key;
};

export const readBasicInfo = async (email) => {
  const key = userKeyFromEmail(email);
  if (!key) return null;
  const snapshot = await get(child(ref(db), `${BASE_PATH}/users/${key}/basic`));
  return snapshot.exists() ? snapshot.val() : null;
};

export const subscribeUserData = (key, cb) => {
  const r = ref(db, `${BASE_PATH}/users/${key}`);
  return onValue(r, (snap) => cb(snap.val() || {}));
};

export const savePinHash = async (key, pinHash) => {
  await update(ref(db, `${BASE_PATH}/users/${key}`), { pinHash });
};

export const readPinHash = async (key) => {
  const snapshot = await get(child(ref(db), `${BASE_PATH}/users/${key}/pinHash`));
  return snapshot.exists() ? snapshot.val() : null;
};

export const writeDeepInfo = async (key, data) => {
  await set(ref(db, `${BASE_PATH}/users/${key}/deep`), data);
};

export const readDeepInfo = async (key) => {
  const snapshot = await get(child(ref(db), `${BASE_PATH}/users/${key}/deep`));
  return snapshot.exists() ? snapshot.val() : null;
};

// Reminders API
export const addReminder = async (key, reminder) => {
  const r = ref(db, `${BASE_PATH}/users/${key}/reminders`);
  await push(r, {
    ...reminder,
    createdAt: new Date().toISOString(),
    status: reminder.status || "pending",
  });
};

export const subscribeReminders = (key, cb) => {
  const r = ref(db, `${BASE_PATH}/users/${key}/reminders`);
  return onValue(r, (snap) => cb(snap.val() || {}));
};

export const updateReminder = async (key, id, patch) => {
  await update(ref(db, `${BASE_PATH}/users/${key}/reminders/${id}`), patch);
};

// History API (intake, uploads, consultations)
export const addHistoryEntry = async (key, type, entry) => {
  const r = ref(db, `${BASE_PATH}/users/${key}/history/${type}`);
  await push(r, { ...entry, ts: new Date().toISOString() });
};

export const subscribeHistory = (key, type, cb) => {
  const r = ref(db, `${BASE_PATH}/users/${key}/history/${type}`);
  return onValue(r, (snap) => cb(snap.val() || {}));
};

export const readHistory = async (key) => {
  const snapshot = await get(child(ref(db), `${BASE_PATH}/users/${key}/history`));
  return snapshot.exists() ? snapshot.val() : {};
};

// Read full user (basic + deep + pinHash + reminders + history)
export const readUserByKey = async (key) => {
  const snapshot = await get(child(ref(db), `${BASE_PATH}/users/${key}`));
  return snapshot.exists() ? snapshot.val() : {};
};

export const readReminders = async (key) => {
  const snapshot = await get(child(ref(db), `${BASE_PATH}/users/${key}/reminders`));
  return snapshot.exists() ? snapshot.val() : {};
};

// QR Storage helpers
export const uploadQrPng = async (key, type, blob) => {
  const path = `${BASE_PATH}/qrcodes/${key}/${type}.png`;
  const fileRef = sRef(storage, path);
  await uploadBytes(fileRef, blob, { contentType: "image/png" });
  const url = await getDownloadURL(fileRef);
  // save url under user profile for convenient read
  await update(ref(db, `${BASE_PATH}/users/${key}/qr`), { [`${type}Url`]: url });
  return url;
};

// Save share links (the URLs encoded into QR), e.g., https://yourapp/.../#/public/:key
export const updateQrLinks = async (key, links) => {
  await update(ref(db, `${BASE_PATH}/users/${key}/qr`), links);
};

// Auth helpers
export const onAuthChanged = (cb) => onAuthStateChanged(auth, cb);
export const registerWithEmail = (email, password) => createUserWithEmailAndPassword(auth, email, password);
export const loginWithEmail = (email, password) => signInWithEmailAndPassword(auth, email, password);
export const logout = () => signOut(auth);


