// Exports Excel (classeurs mis en forme) et données de rapport pour PAV Régie.
// Tout est calculé dans l'application à partir des données du serveur PAV (lecture seule) ; rien n'est modifié.
import axios from "axios";
import { API } from "../pages/parc/shared";

let XLSX; const lib = async () => (XLSX = XLSX || (await import("xlsx-js-style")));

const fmtDate = (v) => { if (!v) return ""; const d = new Date(v); return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleDateString("fr-FR"); };
const fmtDT = (v) => { if (!v) return ""; const d = new Date(v); return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }); };
const RESULT = { conforme: "N° de série conforme", ecart: "ÉCART de n° de série", present: "Présence confirmée", sans_reference: "N° lu (fiche sans n° de série)" };

const get = async (path, params) => (await axios.get(`${API}${path}`, { params })).data;
export async function loadAll() {
  const [materiel, parc, stats, seances, incidents, contacts, fournisseurs] = await Promise.all([
    get("/materiel", { include_archived: false }).catch(() => []), get("/materiel-parc/items").catch(() => []), get("/materiel-parc/stats").catch(() => null),
    get("/regisseur-seances").catch(() => []), get("/regisseur-incidents").catch(() => []), get("/regisseur-contacts").catch(() => []), get("/fournisseurs").catch(() => []),
  ]);
  return { materiel, parc, stats, seances, incidents, contacts, fournisseurs };
}

// ---- feuilles ----
export const sheets = {
  stock: (d) => ({ name: "Stock", cols: ["Nom", "Catégorie", "Quantité", "Marque", "Modèle", "N° de série", "Référence", "Statut", "État", "Salle", "Groupe", "Date d'achat", "Notes"],
    rows: d.materiel.map((m) => [m.nom, m.categorie, m.quantite, m.marque, m.modele, m.numero_serie, m.reference, m.statut, m.etat, m.salle, m.groupe, fmtDate(m.date_achat), m.notes]) }),
  parc: (d) => ({ name: "Parc (QR)", cols: ["Code QR", "Nom", "Catégorie", "Marque", "Modèle", "N° de série", "Statut", "Dernière vérification", "Résultat", "Vérifié par"],
    rows: d.parc.map((p) => [p.code || "(pas d'étiquette)", p.nom, p.categorie, p.marque, p.modele, p.numero_serie, p.statut, fmtDT(p.last_scan_at), RESULT[p.last_result] || (p.last_scan_at ? p.last_result : "Jamais vérifié"), p.last_scan_by]) }),
  seances: (d) => ({ name: "Séances", cols: ["Date", "Poste", "Superviseur", "Début", "Fin", "Équipe", "Matériel sorti", "Matériel rentré", "Observations", "Interventions"],
    rows: d.seances.map((s) => [fmtDate(s.date), s.poste, s.superviseur, s.horaire_debut, s.horaire_fin, (s.equipe || []).filter((e) => e.nom).map((e) => `${e.role}: ${e.nom}`).join(" · "),
      (s.equipements || []).filter((e) => e.sortie || Object.values(e.checks || {}).some((c) => c?.sortie)).map((e) => e.nom).join(", "),
      (s.equipements || []).filter((e) => e.entree || Object.values(e.checks || {}).some((c) => c?.entree)).map((e) => e.nom).join(", "), s.observations, s.interventions]) }),
  incidents: (d) => ({ name: "Incidents", cols: ["Date", "Poste", "Équipement", "Déclaré par", "Fréquence", "Problème", "Résolution", "Date de fin", "Suivi par", "Commentaire"],
    rows: d.incidents.map((i) => [fmtDate(i.date), i.poste, i.equipement_concerne, i.cadreur_regisseur, i.frequence, i.description_probleme, i.resolution, fmtDate(i.date_fin), i.responsable_suivi, i.commentaire]) }),
  contacts: (d) => ({ name: "Contacts", cols: ["Type", "Nom", "Interlocuteur", "E-mail", "Téléphone", "Autres contacts", "Adresse", "Catégorie", "N° SIRET", "N° client", "Site", "Notation", "Notes"],
    rows: d.contacts.map((c) => [c.type_contact, c.nom, c.contact, c.email, c.telephone, (c.contacts_secondaires || []).map((p) => `${p.nom || ""} ${p.telephone || ""}`.trim()).join(" · "), c.adresse, c.categorie, c.n_siret, c.n_client, c.site, c.notation, c.notes]) }),
  fournisseurs: (d) => ({ name: "Fournisseurs", cols: ["Nom", "Contact", "E-mail", "Téléphone", "Adresse", "Catégorie", "Statut"], rows: d.fournisseurs.map((f) => [f.nom, f.contact, f.email, f.telephone, f.adresse, f.categorie, f.statut]) }),
};

const HEAD = { font: { bold: true, color: { rgb: "FFFFFF" }, name: "Calibri", sz: 11 }, fill: { fgColor: { rgb: "1F2A44" } }, alignment: { vertical: "center", wrapText: true }, border: { bottom: { style: "medium", color: { rgb: "6A8DFF" } } } };
const CELL = { font: { name: "Calibri", sz: 10 }, alignment: { vertical: "top", wrapText: true }, border: { bottom: { style: "hair", color: { rgb: "C9CFDD" } } } };

function addSheet(wb, { name, cols, rows }, X) {
  const aoa = [cols, ...rows.map((r) => r.map((v) => (v == null ? "" : v)))];
  const ws = X.utils.aoa_to_sheet(aoa);
  const widths = cols.map((c, i) => ({ wch: Math.min(48, Math.max(c.length + 2, ...rows.slice(0, 200).map((r) => String(r[i] ?? "").length + 2))) }));
  ws["!cols"] = widths; ws["!rows"] = [{ hpt: 24 }];
  ws["!autofilter"] = { ref: X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(0, aoa.length - 1), c: cols.length - 1 } }) };
  ws["!freeze"] = { xSplit: 0, ySplit: 1 };
  ws["!views"] = [{ state: "frozen", ySplit: 1 }];
  const range = X.utils.decode_range(ws["!ref"] || "A1");
  for (let r = range.s.r; r <= range.e.r; r++) for (let c = range.s.c; c <= range.e.c; c++) {
    const a = X.utils.encode_cell({ r, c }); if (!ws[a]) ws[a] = { t: "s", v: "" };
    ws[a].s = r === 0 ? HEAD : { ...CELL, fill: r % 2 === 0 ? { fgColor: { rgb: "F4F6FB" } } : undefined };
  }
  X.utils.book_append_sheet(wb, ws, name.slice(0, 31));
}

/** Résumé chiffré de l'inventaire (utilisé par le rapport imprimable et la feuille « Synthèse »). */
export function summary(d) {
  const byCat = {}; d.materiel.forEach((m) => { const k = m.categorie || "Sans catégorie"; (byCat[k] = byCat[k] || { lignes: 0, quantite: 0 }); byCat[k].lignes += 1; byCat[k].quantite += Number(m.quantite) || 0; });
  const byStatut = {}; d.materiel.forEach((m) => { const k = m.statut || "—"; byStatut[k] = (byStatut[k] || 0) + 1; });
  const ids = (a) => new Set(a || []); const ecarts = ids(d.stats?.ecarts_ids), sansSerie = ids(d.stats?.sans_serie_ids), jamais = ids(d.stats?.jamais_ids);
  const pick = (set) => d.parc.filter((p) => set.has(p.id));
  return {
    total: d.materiel.length, quantiteTotale: d.materiel.reduce((a, m) => a + (Number(m.quantite) || 0), 0), byCat, byStatut, stats: d.stats,
    ecarts: pick(ecarts), sansSerie: pick(sansSerie), jamais: pick(jamais),
    incidentsOuverts: d.incidents.filter((i) => !i.date_fin && !i.resolution), seancesRecentes: [...d.seances].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 15),
  };
}

function summarySheet(d) {
  const s = summary(d); const st = s.stats || {};
  const rows = [
    ["PAV Régie — synthèse de l'inventaire", ""], ["Généré le", fmtDT(new Date().toISOString())], ["", ""],
    ["Fiches de matériel", s.total], ["Quantité totale", s.quantiteTotale], ["Étiquetés (QR)", st.etiquetes ?? "—"], ["Vérifiés récemment", st.verifies_recemment ?? "—"], ["Jamais vérifiés", st.jamais_verifies ?? "—"],
    ["Écarts de n° de série", st.ecarts ?? "—"], ["Fiches sans n° de série", st.sans_numero_serie ?? "—"], ["Incidents ouverts", s.incidentsOuverts.length], ["", ""],
    ["Par catégorie", "Lignes · Quantité"], ...Object.entries(s.byCat).sort((a, b) => b[1].quantite - a[1].quantite).map(([k, v]) => [k, `${v.lignes} · ${v.quantite}`]), ["", ""],
    ["Par statut", "Fiches"], ...Object.entries(s.byStatut).map(([k, v]) => [k, v]),
  ];
  return { name: "Synthèse", cols: ["Indicateur", "Valeur"], rows: rows.slice(0), isSummary: true };
}

export async function exportWorkbook(d, keys, filename) {
  const X = await lib(); const wb = X.utils.book_new();
  if (keys.includes("synthese")) addSheet(wb, summarySheet(d), X);
  keys.filter((k) => sheets[k]).forEach((k) => addSheet(wb, sheets[k](d), X));
  const out = X.write(wb, { bookType: "xlsx", type: "array", cellStyles: true });
  const blob = new Blob([out], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return filename;
}
export const stamp = () => new Date().toISOString().slice(0, 10);
export { fmtDate, fmtDT, RESULT };
