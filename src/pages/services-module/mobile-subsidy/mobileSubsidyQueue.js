// SV-012: cases started on the phone are queued here first and synced to dbt /v1/mobile-subsidy/cases/sync.
// IndexedDB (not localStorage): logout clears localStorage, which would lose cases not yet synced. Every case keeps the
// user who recorded it, and only that user's cases are synced with their login.
import api from "../../../services/auth/api";

const DB_NAME = "ereshme-sv012";
const STORE = "cases";
const SYNC_URL = (process.env.REACT_APP_API_BASE_URL_DBT || "") + "mobile-subsidy/cases/sync";
export const QUEUE_EVENT = "sv012-queue-changed";

function openDb() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) {
      reject(new Error("This browser cannot keep cases offline."));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "clientRef" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run(mode, fn) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const store = tx.objectStore(STORE);
    const out = fn(store);
    tx.oncomplete = () => { db.close(); resolve(out && "result" in out ? out.result : undefined); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}

const notify = () => window.dispatchEvent(new Event(QUEUE_EVENT));
const currentUser = () => localStorage.getItem("userMasterId") || "";

/** Unique id from the phone (works on http too, where crypto.randomUUID is not available). */
export function newClientRef() {
  const bytes = new Uint8Array(8);
  if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  const rnd = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `m${currentUser()}-${Date.now().toString(36)}-${rnd}`;
}

export async function listQueued() {
  const user = currentUser();
  const all = (await run("readonly", (s) => s.getAll())) || [];
  return all.filter((x) => x.userMasterId === user).sort((a, b) => String(b.capturedAt).localeCompare(String(a.capturedAt)));
}

export async function enqueue(item) {
  await run("readwrite", (s) => s.put({ ...item, userMasterId: currentUser(), state: "PENDING", message: null }));
  notify();
}

export async function discard(clientRef) {
  await run("readwrite", (s) => s.delete(clientRef));
  notify();
}

async function update(clientRef, patch) {
  const db = await openDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    const get = store.get(clientRef);
    get.onsuccess = () => { if (get.result) store.put({ ...get.result, ...patch }); };
    tx.oncomplete = () => { db.close(); resolve(); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}

let syncing = null;

/**
 * Sends this user's pending cases. Created / already received -> removed from the phone; rejected -> kept with the
 * reason (the officer can discard it); not reachable / failed -> kept for the next try. Returns the server results.
 */
export function syncQueued() {
  if (syncing) return syncing;
  syncing = (async () => {
    try {
      const pending = (await listQueued()).filter((x) => x.state === "PENDING");
      if (!pending.length || !navigator.onLine) return [];
      const payload = pending.slice(0, 50).map(({ clientRef, fruitsId, schemeId, subSchemeId, componentId, latitude, longitude, accuracyM, capturedAt, remarks }) =>
        ({ clientRef, fruitsId, schemeId, subSchemeId, componentId, latitude, longitude, accuracyM, capturedAt, remarks }));
      const res = await api.post(SYNC_URL, payload);
      const content = res.data?.content;
      if (!Array.isArray(content)) return [];
      for (const r of content) {
        if (!r.clientRef) continue;
        if (r.status === "CREATED" || r.status === "ALREADY_SYNCED") await discard(r.clientRef);
        else if (r.status === "REJECTED") await update(r.clientRef, { state: "REJECTED", message: r.message });
      }
      notify();
      return content;
    } finally {
      syncing = null;
    }
  })();
  return syncing;
}
