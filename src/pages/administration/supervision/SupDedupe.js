import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Copy, Loader2 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../../components/ui/card';
import { Button } from '../../../components/ui/button';
import { API } from '../constants';

const fmtBytes = (n) => (n >= 1024 ** 3 ? `${(n / 1024 ** 3).toFixed(2)} Go` : `${Math.round((n || 0) / 1024 ** 2)} Mo`);

export function SupDedupe({ isSuperAdmin }) {
  const [st, setSt] = useState(null);
  const [max, setMax] = useState(1);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try { setSt((await axios.get(`${API}/led/storage/dedupe/status`)).data); } catch { setSt(null); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!st?.running) return undefined;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [st?.running, load]);

  const run = async () => {
    setBusy(true);
    try {
      await axios.post(`${API}/led/storage/dedupe`, { max_copies: max, dry_run: true });
      toast.success('Analyse lancée');
      await load();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Impossible de lancer');
    } finally { setBusy(false); }
  };

  const stop = async () => {
    try { await axios.post(`${API}/led/storage/dedupe/stop`); toast.success("Arrêt demandé"); } catch (e) { toast.error(e.response?.data?.detail || "Impossible d'arrêter"); }
  };
  if (!st) return null;
  return (
    <Card>
      <CardHeader className="space-y-0">
        <CardTitle className="flex items-center gap-2 text-base"><Copy className="w-5 h-5" /> Dédoublonnage des fichiers LED</CardTitle>
        <CardDescription>
          Simulation des copies excédentaires. La suppression des médias LED est indisponible.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">Stockages : {(st.targets || []).join(' · ') || '—'}</p>
        {st.running && (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> {st.dry_run ? 'Analyse' : 'Nettoyage'} en cours : {st.checked ?? 0} / {st.total ?? '?'}</p>
            {isSuperAdmin() && <Button size="sm" variant="destructive" onClick={stop}>Arrêter</Button>}
          </div>
        )}
        {!st.running && st.finished_at && !st.error && (
          <p className="text-sm">
            {st.dry_run ? 'Analyse' : 'Nettoyage'} terminé : <strong>{st.excess ?? 0}</strong> copie(s) en trop ({fmtBytes(st.excess_bytes)})
            {st.dry_run ? ' à vérifier' : ' supprimée(s)'}{st.missing ? ` · ${st.missing} fichier(s) introuvable(s) (non touchés)` : ''}.
          </p>
        )}
        {st.error && <p className="text-sm text-destructive">{st.error}</p>}
        {isSuperAdmin() && (
          <div className="flex flex-wrap items-center gap-2">
            <select value={max} onChange={(e) => setMax(Number(e.target.value))} className="h-9 rounded-md border bg-background px-2 text-sm" aria-label="Nombre de copies à garder">
              <option value={1}>Garder 1 copie</option>
              <option value={2}>Garder 2 copies</option>
            </select>
            <Button size="sm" variant="outline" disabled={busy || st.running} onClick={run}>Analyser</Button>
            <Button size="sm" disabled>Supprimer les copies en trop</Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
