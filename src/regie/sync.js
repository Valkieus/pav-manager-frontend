// Synchronisation de PAV Régie avec le serveur PAV (qui est aussi celui de l'iPad des régisseurs : une seule base pour tous).
//  - synchronisation COMPLÈTE à la connexion : tout le contenu « Régisseurs » (stock, parc, séances, incidents, contacts, fournisseurs, notes…)
//    est copié dans la base locale, y compris les archives ;
//  - toutes les 30 s (fenêtre visible) : on relit l'essentiel ; si quelque chose a changé (saisie sur l'iPad, un collègue…), la page se met à jour
//    toute seule quand c'est sans risque (aucune fenêtre ouverte, aucune saisie en cours), sinon un bouton « Actualiser » apparaît.
import axios from "axios";
import { state, emit } from "./offline";

const API = `${process.env.REACT_APP_BACKEND_URL || ""}/api`;
const FULL = [
  ["/materiel", {}], ["/materiel", { include_archived: true }], ["/materiel/categories", {}], ["/materiel-parc/items", {}], ["/materiel-parc/stats", {}],
  ["/regisseur-seances", {}], ["/regisseur-seances/deleted", {}], ["/regisseur-incidents", {}], ["/regisseur-incidents", { include_archived: true }],
  ["/regisseur-contacts", {}], ["/regisseur-contacts", { include_archived: true }], ["/regisseur-notes", {}], ["/fournisseurs", {}], ["/logistique/cameras-indispo", {}],
  ["/enums", {}], ["/maintenance", {}], ["/techniciens/roster", {}], ["/notifications", {}],
  ...(() => { const d = new Date(), n = new Date(d.getFullYear(), d.getMonth() + 1, 1); return [[`/planning/${d.getFullYear()}/${d.getMonth() + 1}`, {}], [`/planning/${n.getFullYear()}/${n.getMonth() + 1}`, {}]]; })(),
];
const WATCH = ["/materiel", "/regisseur-seances", "/regisseur-incidents", "/regisseur-notes", "/materiel-parc/items"];
const SYNC_KEY = "pav_regie_last_sync";

const hash = (s) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return `${s.length}:${h}`; };
const seen = new Map();
let didFull = false, running = false;

export const syncState = { lastSync: Number(localStorage.getItem(SYNC_KEY) || 0) || null, syncing: false, changed: false, error: false };
const listeners = new Set();
export const onSync = (f) => { listeners.add(f); f({ ...syncState }); return () => listeners.delete(f); };
const push = () => listeners.forEach((f) => f({ ...syncState }));

const safeToReload = () => {
  if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return false;
  const a = document.activeElement; if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return false;
  return true;
};

async function fetchSet(path, params) {
  const res = await axios.get(`${API}${path}`, { params, timeout: 30000 });
  return res.data;
}

/** Copie complète (bouton « Synchroniser » et première connexion). */
export async function fullSync({ quiet = false } = {}) {
  if (running || !localStorage.getItem("token")) return false;
  running = true; syncState.syncing = true; syncState.error = false; push();
  let ok = 0;
  try {
    for (let i = 0; i < FULL.length; i += 4) {
      const part = FULL.slice(i, i + 4);
      const out = await Promise.allSettled(part.map(([p, q]) => fetchSet(p, q)));
      out.forEach((r, k) => { if (r.status === "fulfilled") { ok += 1; if (WATCH.includes(part[k][0]) && !part[k][1].include_archived) seen.set(part[k][0], hash(JSON.stringify(r.value))); } });
    }
    syncState.error = ok === 0;
    if (ok > 0) { syncState.lastSync = Date.now(); localStorage.setItem(SYNC_KEY, String(syncState.lastSync)); }
    didFull = true;
  } finally { running = false; syncState.syncing = false; syncState.changed = false; push(); }
  return ok > 0;
}

/** Relecture légère : détecte les changements faits ailleurs (iPad, collègues). */
async function watch() {
  if (running || state.offline) return;
  let changed = false;
  const out = await Promise.allSettled(WATCH.map((p) => fetchSet(p, {})));
  out.forEach((r, k) => {
    if (r.status !== "fulfilled") return;
    const h = hash(JSON.stringify(r.value)); const prev = seen.get(WATCH[k]);
    if (prev !== undefined && prev !== h) changed = true; seen.set(WATCH[k], h);
  });
  syncState.lastSync = Date.now(); localStorage.setItem(SYNC_KEY, String(syncState.lastSync));
  if (changed) {
    if (safeToReload()) { window.location.reload(); return; }
    syncState.changed = true;
  }
  push();
}

export function startAutoSync() {
  const tick = async () => {
    if (document.visibilityState !== "visible" || !localStorage.getItem("token") || window.location.pathname.startsWith("/login")) return;
    try { if (!didFull) await fullSync(); else await watch(); } catch { /* le mode hors ligne s'en charge */ }
  };
  setTimeout(tick, 2500);
  setInterval(tick, 30000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") tick(); });
  window.addEventListener("online", () => { didFull = false; tick(); });
}
