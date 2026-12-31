// Cache hors ligne de « PAV Régie » : les lectures (matériel, parc, séances, contacts, incidents, fournisseurs…) sont gardées dans une base locale
// (IndexedDB). Sans réseau, l'application continue d'afficher les dernières données connues ; les écritures sont refusées avec un message clair
// (pas de file d'attente cachée : jamais de modification « fantôme »).
import axios from "axios";

const DB = "pav-regie-cache", STORE = "responses";
// Toute lecture JSON de l'API est gardée (sauf fichiers, exports et connexion) : les pages sortent ainsi complètes même sans réseau.
const CACHEABLE = { test: (u) => /\/api\//.test(u || "") && !/\/api\/(uploads|files|auth\/(login|forgot|reset|passkey))|\/(download|export|pdf|poster|thumb)/i.test(u || "") };
let dbp = null;
const open = () => dbp || (dbp = new Promise((resolve, reject) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(STORE);
  r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
}));
const tx = async (mode, fn) => { const db = await open(); return new Promise((resolve, reject) => { const t = db.transaction(STORE, mode); const out = fn(t.objectStore(STORE)); t.oncomplete = () => resolve(out && out.result !== undefined ? out.result : undefined); t.onerror = () => reject(t.error); }); };
const key = (config) => `${(config.baseURL || "")}${config.url}?${new URLSearchParams(config.params || {}).toString()}`;

export const state = { offline: false, cachedAt: null, listeners: new Set() };
export const emit = () => state.listeners.forEach((f) => f({ offline: state.offline, cachedAt: state.cachedAt }));
export const subscribe = (f) => { state.listeners.add(f); f({ offline: state.offline, cachedAt: state.cachedAt }); return () => state.listeners.delete(f); };

export function installOfflineCache() {
  axios.interceptors.response.use(
    (res) => {
      const c = res.config || {};
      if ((c.method || "get") === "get" && CACHEABLE.test(c.url || "") && res.data && typeof res.data === "object" && JSON.stringify(res.data).length < 3e6) {
        tx("readwrite", (s) => s.put({ data: res.data, at: Date.now() }, key(c))).catch(() => {});
      }
      if (state.offline) { state.offline = false; emit(); }
      return res;
    },
    async (err) => {
      const c = err.config || {};
      const network = !err.response;
      if (!network) return Promise.reject(err);
      if (!state.offline) { state.offline = true; emit(); }
      if ((c.method || "get") === "get" && CACHEABLE.test(c.url || "")) {
        try {
          const hit = await tx("readonly", (s) => s.get(key(c)));
          if (hit) { state.cachedAt = hit.at; emit(); return { data: hit.data, status: 200, statusText: "OK (hors ligne)", headers: { "x-regie-offline": "1" }, config: c, request: {} }; }
        } catch { /* pas de cache */ }
      }
      err.response = { status: 0, data: { detail: "Hors ligne : cette action nécessite une connexion. Vos données déjà chargées restent consultables." } };
      return Promise.reject(err);
    },
  );
  window.addEventListener("online", () => { state.offline = false; emit(); });
  window.addEventListener("offline", () => { state.offline = true; emit(); });
}

/** Exporte toute la base locale (dernières données connues) en JSON, via la fenêtre « Enregistrer sous » du bureau. */
export async function exportCache() {
  const db = await open();
  const rows = await new Promise((resolve, reject) => {
    const out = {}; const t = db.transaction(STORE, "readonly"); const s = t.objectStore(STORE); const c = s.openCursor();
    c.onsuccess = () => { const cur = c.result; if (cur) { out[cur.key] = cur.value; cur.continue(); } else resolve(out); };
    c.onerror = () => reject(c.error);
  });
  const clean = {};
  for (const [k, v] of Object.entries(rows)) clean[k.replace(/^.*\/api\//, "/api/").replace(/\?$/, "")] = { enregistre_le: new Date(v.at).toISOString(), donnees: v.data };
  const text = JSON.stringify({ application: "PAV Régie", exporte_le: new Date().toISOString(), contenu: clean }, null, 2);
  const name = `pav-regie-base-locale-${new Date().toISOString().slice(0, 10)}.json`;
  if (window.regie?.saveFile) return window.regie.saveFile(name, text);
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "application/json" })); a.download = name; a.click(); return { ok: true };
}

/** Liaison avec l'application de bureau : menu « Aller à » et « Exporter la base locale ». */
export function installDesktopBridge() {
  if (!window.regie) return;
  window.regie.onNavigate((p) => { window.history.pushState({}, "", p); window.dispatchEvent(new PopStateEvent("popstate")); });
  window.regie.onExportCache(() => exportCache().catch(() => {}));
}
