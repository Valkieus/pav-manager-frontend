import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Download, Monitor, Apple, Loader2, ShieldCheck, Info } from "lucide-react";
import { Button } from "../components/ui/button";
import { API } from "./parc/shared";

// Téléchargement des applications de bureau PAV (Windows / Mac). Les liens sont signés et valables quelques minutes (voir le serveur PAV).
const mb = (n) => (n ? `${Math.round(n / 1048576)} Mo` : "");
const GROUPS = [
  { title: "PAV Manager — version complète", desc: "Tout PAV Manager dans une application de bureau : planning, effectif, régisseurs, parc matériel, documents… avec mode hors ligne en lecture.", keys: ["win-complet", "mac-arm64", "mac-x64"] },
  { title: "PAV Régie — régisseurs", desc: "L'essentiel des régisseurs : stock, entrées / sorties (synchronisées avec l'iPad), parc matériel et QR codes, exports Excel et rapports.", keys: ["win-regie"] },
];

export default function Applications() {
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState("");
  useEffect(() => { axios.get(`${API}/downloads`).then((r) => setData(r.data)).catch(() => setData({ configured: false, items: [], error: true })); }, []);
  const get = async (key) => {
    setBusy(key);
    try { const r = await axios.get(`${API}/downloads/${key}/link`); window.location.assign(r.data.url); toast.success("Téléchargement lancé", { description: r.data.name }); }
    catch (e) { toast.error(e.response?.data?.detail || "Téléchargement impossible"); } finally { setTimeout(() => setBusy(""), 1500); }
  };
  const by = Object.fromEntries((data?.items || []).map((i) => [i.key, i]));
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-3 sm:p-6" data-testid="applications">
      <div>
        <h1 className="text-xl font-bold sm:text-2xl">Applications</h1>
        <p className="text-sm text-muted-foreground">Installe PAV sur ton ordinateur. Tu te connectes avec le même compte que sur le site{data?.version ? ` · version ${data.version}` : ""}.</p>
      </div>
      {!data ? <div className="flex justify-center p-10"><Loader2 className="h-6 w-6 animate-spin" /></div>
        : !data.configured || !data.items.length ? (
          <div className="rounded-xl border p-5 text-sm text-muted-foreground">{data.error ? "Liste momentanément indisponible, réessaie dans un instant." : "Les applications ne sont pas encore disponibles au téléchargement. Elles apparaîtront ici dès leur publication."}</div>
        ) : GROUPS.map((g) => {
          const items = g.keys.map((k) => by[k]).filter(Boolean); if (!items.length) return null;
          return (
            <section key={g.title} className="space-y-3 rounded-xl border bg-card p-4">
              <div><h2 className="font-semibold">{g.title}</h2><p className="text-sm text-muted-foreground">{g.desc}</p></div>
              <div className="grid gap-2 sm:grid-cols-3">
                {items.map((i) => (
                  <Button key={i.key} variant="outline" className="h-auto justify-start gap-3 py-3 text-left" disabled={!!busy} onClick={() => get(i.key)} data-testid={`dl-${i.key}`}>
                    {busy === i.key ? <Loader2 className="h-5 w-5 animate-spin" /> : i.platform.startsWith("Mac") ? <Apple className="h-5 w-5" /> : <Monitor className="h-5 w-5" />}
                    <span className="flex flex-col"><span className="font-medium">{i.platform}</span><span className="text-xs text-muted-foreground">{mb(i.size)} · <Download className="inline h-3 w-3" /> télécharger</span></span>
                  </Button>
                ))}
              </div>
            </section>
          );
        })}
      <section className="space-y-2 rounded-xl border bg-muted/30 p-4 text-sm">
        <div className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-4 w-4 text-primary" />Premier lancement (applications gratuites, non signées par Microsoft / Apple)</div>
        <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
          <li><b>Windows</b> : si « Windows a protégé votre ordinateur » s'affiche, clique sur <i>Informations complémentaires</i> puis <i>Exécuter quand même</i>.</li>
          <li><b>Mac</b> : ouvre le .dmg, glisse l'application dans Applications, puis clic droit sur l'icône → <i>Ouvrir</i> → <i>Ouvrir</i> (une seule fois). Si macOS la dit « endommagée », colle dans Terminal : <code className="rounded bg-muted px-1">xattr -cr "/Applications/PAV Manager.app"</code>.</li>
        </ul>
        <div className="flex items-start gap-2 text-xs text-muted-foreground"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />La connexion par Face ID / passkey n'est pas disponible dans l'application : utilise ton identifiant et ton mot de passe. Pas de mise à jour automatique : reviens ici pour la dernière version.</div>
      </section>
    </div>
  );
}
