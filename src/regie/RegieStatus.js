import { useEffect, useState } from "react";
import { WifiOff, Wifi, RefreshCw } from "lucide-react";
import { subscribe } from "./offline";
import { onSync, fullSync } from "./sync";

// Pastille d'état de la connexion (application de bureau PAV Régie).
export default function RegieStatus() {
  const [s, setS] = useState({ offline: false, cachedAt: null });
  const [y, setY] = useState({});
  useEffect(() => subscribe(setS), []);
  useEffect(() => onSync(setY), []);
  const when = s.cachedAt ? new Date(s.cachedAt).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : null;
  const at = y.lastSync ? new Date(y.lastSync).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }) : null;
  return (
    <div className="fixed bottom-3 right-3 z-[80] flex items-center gap-2" data-testid="regie-status">
      {y.changed && (
        <button type="button" onClick={() => window.location.reload()} className="rounded-full border border-sky-500/60 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-500 shadow-lg backdrop-blur">
          Nouveautés (iPad / équipe) · Actualiser</button>
      )}
      {!s.offline && process.env.REACT_APP_REGIE === "1" && (
        <button type="button" disabled={y.syncing} onClick={() => fullSync()} title="Copier tout le contenu du serveur dans la base locale"
          className="flex items-center gap-1.5 rounded-full border border-border bg-background/80 px-3 py-1.5 text-xs font-medium text-muted-foreground shadow-lg backdrop-blur hover:text-foreground">
          <RefreshCw className={`h-3.5 w-3.5 ${y.syncing ? "animate-spin" : ""}`} />{y.syncing ? "Synchronisation…" : at ? `Synchro ${at}` : "Synchroniser"}</button>
      )}
      <div role="status" aria-live="polite"
        className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium shadow-lg backdrop-blur ${s.offline ? "border-amber-500/60 bg-amber-500/15 text-amber-600" : "border-emerald-500/40 bg-emerald-500/10 text-emerald-600"}`}>
        {s.offline ? <WifiOff className="h-3.5 w-3.5" /> : <Wifi className="h-3.5 w-3.5" />}
        {s.offline ? `Hors ligne${when ? ` · données du ${when}` : ""}` : "Connecté"}
      </div>
    </div>
  );
}
