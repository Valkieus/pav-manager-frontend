import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { FileSpreadsheet, Printer, FileText, Loader2, Package, QrCode, ClipboardList, AlertTriangle, Contact2, Truck, BarChart3, Download } from "lucide-react";
import { Button } from "../components/ui/button";
import { loadAll, exportWorkbook, summary, sheets, stamp, fmtDate, fmtDT, RESULT } from "./reports";
import "./regie.css";

const CARDS = [
  { key: "stock", label: "Stock", desc: "Tout le matériel : catégorie, quantité, n° de série, état, salle.", icon: Package, file: "stock" },
  { key: "parc", label: "Parc matériel (QR)", desc: "Codes QR, dernière vérification et résultat pour chaque fiche.", icon: QrCode, file: "parc-qr" },
  { key: "seances", label: "Entrées / sorties", desc: "Séances : équipe, matériel sorti et rentré, observations.", icon: ClipboardList, file: "seances" },
  { key: "incidents", label: "Incidents", desc: "Problèmes déclarés, résolutions et suivi.", icon: AlertTriangle, file: "incidents" },
  { key: "contacts", label: "Contacts", desc: "Annuaire des régisseurs : fournisseurs, prestataires, clients.", icon: Contact2, file: "contacts" },
  { key: "fournisseurs", label: "Fournisseurs", desc: "Liste des fournisseurs actifs.", icon: Truck, file: "fournisseurs" },
];

export default function ExportsPage() {
  const [d, setD] = useState(null);
  const [busy, setBusy] = useState("");
  const load = useCallback(async () => { try { setD(await loadAll()); } catch { toast.error("Chargement impossible."); } }, []);
  useEffect(() => { load(); }, [load]);

  const run = async (label, keys, file) => {
    if (!d) return; setBusy(label);
    try { const name = await exportWorkbook(d, keys, `pav-regie-${file}-${stamp()}.xlsx`); toast.success(`Excel prêt : ${name}`, { description: "Choisissez l'emplacement d'enregistrement." }); }
    catch (e) { toast.error("Export impossible : " + (e?.message || "erreur")); } finally { setBusy(""); }
  };
  const printReport = () => window.print();
  const savePdf = async () => {
    if (window.regie?.savePdf) { const r = await window.regie.savePdf(`pav-regie-rapport-${stamp()}.pdf`); if (r?.ok) toast.success("PDF enregistré", { description: r.path }); }
    else window.print();
  };
  const s = d ? summary(d) : null;

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-3 sm:p-6" data-testid="regie-exports">
      <div className="no-print">
        <h1 className="text-xl font-bold sm:text-2xl">Exports et rapports</h1>
        <p className="text-sm text-muted-foreground">Fichiers Excel mis en forme (filtres, en-têtes figés) et rapport d'inventaire prêt à imprimer. Les données sont celles du serveur PAV (ou la dernière copie locale hors ligne).</p>
      </div>

      <div className="no-print grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CARDS.map((c) => (
          <div key={c.key} className="flex flex-col rounded-xl border bg-card p-4">
            <div className="flex items-center gap-2 font-semibold"><c.icon className="h-4 w-4 text-primary" />{c.label}</div>
            <p className="mt-1 flex-1 text-sm text-muted-foreground">{c.desc}</p>
            <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground"><span>{d ? `${sheets[c.key](d).rows.length} ligne${sheets[c.key](d).rows.length > 1 ? "s" : ""}` : "…"}</span>
              <Button size="sm" variant="outline" disabled={!d || !!busy} onClick={() => run(c.key, [c.key], c.file)} data-testid={`export-${c.key}`}>
                {busy === c.key ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <FileSpreadsheet className="mr-1 h-3.5 w-3.5" />}Excel</Button></div>
          </div>
        ))}
      </div>

      <div className="no-print flex flex-wrap items-center gap-2 rounded-xl border border-primary/40 bg-primary/5 p-4">
        <BarChart3 className="h-5 w-5 text-primary" />
        <div className="mr-auto"><div className="font-semibold">Classeur complet</div><div className="text-sm text-muted-foreground">Synthèse + toutes les feuilles dans un seul fichier Excel.</div></div>
        <Button disabled={!d || !!busy} onClick={() => run("all", ["synthese", "stock", "parc", "seances", "incidents", "contacts", "fournisseurs"], "classeur-complet")} data-testid="export-all">
          {busy === "all" ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Download className="mr-1 h-4 w-4" />}Télécharger le classeur</Button>
      </div>

      <div className="no-print flex flex-wrap gap-2">
        <Button variant="outline" onClick={printReport} disabled={!d}><Printer className="mr-1 h-4 w-4" />Imprimer le rapport</Button>
        <Button variant="outline" onClick={savePdf} disabled={!d}><FileText className="mr-1 h-4 w-4" />Enregistrer en PDF</Button>
      </div>

      {!d ? <div className="flex justify-center p-10 no-print"><Loader2 className="h-6 w-6 animate-spin" /></div> : (
        <section id="regie-report" className="rounded-xl border bg-white p-6 text-slate-900 shadow-sm" data-testid="regie-report">
          <div className="rep-h"><h1 style={{ fontSize: 22, margin: 0 }}>Rapport d'inventaire — PAV Régie</h1><div style={{ color: "#5b6478", fontSize: 12 }}>Production Audiovisuelle · généré le {fmtDT(new Date().toISOString())}</div></div>
          <div className="rep-kpis">
            <div className="rep-kpi"><b>{s.total}</b><span>fiches de matériel</span></div><div className="rep-kpi"><b>{s.quantiteTotale}</b><span>pièces au total</span></div>
            <div className="rep-kpi"><b>{s.stats?.etiquetes ?? "—"}</b><span>étiquetés (QR)</span></div><div className="rep-kpi"><b>{s.stats?.verifies_recemment ?? "—"}</b><span>vérifiés (90 j)</span></div>
            <div className="rep-kpi"><b style={{ color: "#b42318" }}>{s.stats?.ecarts ?? "—"}</b><span>écarts de n° de série</span></div><div className="rep-kpi"><b>{s.stats?.jamais_verifies ?? "—"}</b><span>jamais vérifiés</span></div>
            <div className="rep-kpi"><b>{s.stats?.sans_numero_serie ?? "—"}</b><span>sans n° de série</span></div><div className="rep-kpi"><b style={{ color: "#b54708" }}>{s.incidentsOuverts.length}</b><span>incidents ouverts</span></div>
          </div>
          <h2>Stock par catégorie</h2>
          <table><thead><tr><th>Catégorie</th><th>Fiches</th><th>Quantité</th></tr></thead><tbody>{Object.entries(s.byCat).sort((a, b) => b[1].quantite - a[1].quantite).map(([k, v]) => <tr key={k}><td>{k}</td><td>{v.lignes}</td><td>{v.quantite}</td></tr>)}</tbody></table>
          {s.ecarts.length > 0 && (<><h2>Écarts de numéro de série à contrôler</h2><table><thead><tr><th>Code</th><th>Matériel</th><th>N° de série (fiche)</th><th>Vérifié le</th><th>Par</th></tr></thead><tbody>{s.ecarts.map((p) => <tr key={p.id}><td>{p.code}</td><td>{p.nom}</td><td>{p.numero_serie || "—"}</td><td>{fmtDT(p.last_scan_at)}</td><td>{p.last_scan_by || ""}</td></tr>)}</tbody></table></>)}
          {s.jamais.length > 0 && (<><h2>Jamais vérifiés ({s.jamais.length})</h2><table><thead><tr><th>Code</th><th>Matériel</th><th>Catégorie</th><th>N° de série</th></tr></thead><tbody>{s.jamais.slice(0, 60).map((p) => <tr key={p.id}><td>{p.code || "(pas d'étiquette)"}</td><td>{p.nom}</td><td>{p.categorie}</td><td>{p.numero_serie || "—"}</td></tr>)}</tbody></table>{s.jamais.length > 60 && <p style={{ fontSize: 11, color: "#5b6478" }}>… et {s.jamais.length - 60} autres (voir l'export Excel « Parc »).</p>}</>)}
          {s.incidentsOuverts.length > 0 && (<><h2>Incidents ouverts</h2><table><thead><tr><th>Date</th><th>Poste</th><th>Équipement</th><th>Problème</th><th>Suivi par</th></tr></thead><tbody>{s.incidentsOuverts.slice(0, 40).map((i) => <tr key={i.id}><td>{fmtDate(i.date)}</td><td>{i.poste}</td><td>{i.equipement_concerne || ""}</td><td>{i.description_probleme}</td><td>{i.responsable_suivi || ""}</td></tr>)}</tbody></table></>)}
          <h2>Dernières séances</h2>
          <table><thead><tr><th>Date</th><th>Poste</th><th>Superviseur</th><th>Horaires</th><th>Observations</th></tr></thead><tbody>{s.seancesRecentes.map((x) => <tr key={x.id}><td>{fmtDate(x.date)}</td><td>{x.poste}</td><td>{x.superviseur || ""}</td><td>{[x.horaire_debut, x.horaire_fin].filter(Boolean).join(" – ")}</td><td>{x.observations || ""}</td></tr>)}</tbody></table>
          <p style={{ fontSize: 11, color: "#5b6478", marginTop: 14 }}>Résultats de vérification : {Object.values(RESULT).join(" · ")}.</p>
        </section>
      )}
    </div>
  );
}
