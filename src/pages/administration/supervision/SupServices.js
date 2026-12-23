import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Loader2, RefreshCw, ExternalLink } from 'lucide-react';
import { Button } from '../../../components/ui/button';
import { API } from '../constants';

// « Supervision PAV » (mesure toutes les 5 minutes de tous les sites et synchronisations), intégrée ici : aucune nouvelle connexion,
// la session du Super Admin est relayée par le serveur PAV. Super Admin uniquement.
const LABEL = { ok: 'Opérationnel', warn: 'Dégradé', down: 'En panne' };
const TONE = { ok: 'bg-emerald-500', warn: 'bg-amber-500', down: 'bg-red-500' };
const TXT = { ok: 'text-emerald-600', warn: 'text-amber-600', down: 'text-red-600' };
const ago = (t) => {
  if (!t) return 'jamais';
  const m = Math.round((Date.now() - t) / 60000);
  return m < 1 ? "à l'instant" : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : `il y a ${Math.round(m / 1440)} j`;
};
const fmt = (t) => (t ? new Date(t).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');

function Bars({ series = [] }) {
  const pad = Math.max(0, 96 - series.length);
  return (
    <div className="flex h-7 items-end gap-px" aria-hidden="true">
      {Array.from({ length: pad }).map((_, i) => <i key={`p${i}`} className="h-3 w-full rounded-sm bg-muted" />)}
      {series.map(([c], i) => <i key={i} className={`h-full w-full rounded-sm ${c === 2 ? 'bg-red-500' : c === 1 ? 'bg-amber-500' : 'bg-emerald-500'}`} />)}
    </div>
  );
}

function ServiceCard({ s }) {
  return (
    <article className="rounded-xl border bg-card p-4 space-y-2" data-testid={`svc-${s.id}`}>
      <h3 className="flex items-center gap-2 font-semibold"><span className={`inline-block h-2.5 w-2.5 rounded-full ${TONE[s.status] || 'bg-muted-foreground'}`} />{s.name}</h3>
      <p className="text-sm text-muted-foreground">{s.desc}</p>
      <div className={`text-sm font-semibold ${TXT[s.status] || ''}`}>
        {LABEL[s.status] || 'Pas encore mesuré'}{s.ms != null && <span className="ml-1 font-mono font-normal text-muted-foreground">· {s.ms} ms</span>}
      </div>
      {s.note && <p className="text-xs text-muted-foreground">{s.note}</p>}
      <Bars series={s.series} />
      <div className="flex flex-wrap justify-between gap-x-3 text-xs text-muted-foreground">
        <span>Dispo. 24 h : <b className="font-mono">{s.up24 ?? '—'}{s.up24 != null ? ' %' : ''}</b></span>
        <span>7 j : <b className="font-mono">{s.up7 ?? '—'}{s.up7 != null ? ' %' : ''}</b></span>
        <span>{s.status === 'ok' ? 'OK' : 'depuis'} {ago(s.since)}</span>
      </div>
    </article>
  );
}

export function SupServices() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState('services');
  const [feed, setFeed] = useState(null);

  const load = useCallback(async () => {
    try { const r = await axios.get(`${API}/supervision/services`); setData(r.data); setErr(''); } catch (e) { setErr(e.response?.data?.detail || 'Supervision indisponible'); }
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, [load]);

  const run = async () => {
    setBusy(true);
    try { await axios.post(`${API}/supervision/services/run`); await load(); } catch (e) { toast.error(e.response?.data?.detail || 'Mesure impossible'); } finally { setBusy(false); }
  };
  const openTab = async (k) => {
    setTab(k);
    if (k === 'code' && !feed) setFeed(await axios.get(`${API}/supervision/services/feed`).then((r) => r.data).catch(() => ({ configured: false, hint: 'Flux indisponible pour le moment.' })));
  };

  if (!data) {
    return err
      ? <div className="rounded-xl border p-4 text-sm"><p className="text-red-600">{err}</p><a className="mt-2 inline-flex items-center gap-1 text-primary underline" href="https://pav-supervision.netlify.app" target="_blank" rel="noopener noreferrer">Ouvrir le site de supervision <ExternalLink className="h-3.5 w-3.5" /></a></div>
      : <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Chargement…</div>;
  }
  const s = data.summary || {};
  const cls = s.down ? 'down' : s.warn ? 'warn' : 'ok';
  const title = s.down ? `${s.down} service${s.down > 1 ? 's' : ''} en panne` : s.warn ? `${s.warn} service${s.warn > 1 ? 's' : ''} dégradé${s.warn > 1 ? 's' : ''}` : 'Tout fonctionne';
  const groups = [...new Set((data.services || []).map((x) => x.group))];
  const nameOf = (id) => (data.services || []).find((x) => x.id === id)?.name || id;

  return (
    <div className="space-y-4" data-testid="sup-services">
      <div className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${cls === 'down' ? 'border-red-500/50' : cls === 'warn' ? 'border-amber-500/50' : 'border-emerald-500/40'}`} role="status">
        <div className="flex items-center gap-3">
          <span className={`h-3.5 w-3.5 rounded-full ${TONE[cls]}`} />
          <div><h2 className="text-lg font-semibold">{title}</h2>
            <p className="text-sm text-muted-foreground">{s.ok || 0} opérationnel{s.ok > 1 ? 's' : ''}{s.warn ? ` · ${s.warn} dégradé${s.warn > 1 ? 's' : ''}` : ''}{s.down ? ` · ${s.down} en panne` : ''} · dernière mesure {ago(data.checkedAt)}</p></div>
        </div>
        <Button size="sm" onClick={run} disabled={busy}>{busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}Vérifier maintenant</Button>
      </div>
      <div className="flex gap-1.5 border-b" role="tablist">
        {[['services', 'Services'], ['incidents', 'Incidents et versions'], ['code', 'Code et déploiements']].map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => openTab(k)} className={`px-3 py-2 text-sm font-medium border-b-2 -mb-px ${tab === k ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground'}`}>{l}</button>
        ))}
      </div>
      {tab === 'services' && groups.map((g) => (
        <section key={g} className="space-y-2"><h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{g}</h3>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{data.services.filter((x) => x.group === g).map((x) => <ServiceCard key={x.id} s={x} />)}</div></section>
      ))}
      {tab === 'incidents' && ((data.incidents || []).length
        ? <div className="divide-y rounded-xl border">{data.incidents.map((i, n) => <div key={n} className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 p-3 text-sm sm:grid-cols-[110px_180px_1fr]"><span className="font-mono text-xs text-muted-foreground">{fmt(i.t)}</span><span className="font-medium">{nameOf(i.service)}</span><span className="col-span-2 sm:col-span-1">{i.msg}</span></div>)}</div>
        : <p className="rounded-xl border p-4 text-sm text-muted-foreground">Aucun incident ni nouvelle version détectés pour l'instant.</p>)}
      {tab === 'code' && (!feed ? <p className="text-sm text-muted-foreground">Chargement…</p>
        : !feed.configured ? <p className="rounded-xl border p-4 text-sm text-muted-foreground">{feed.hint}</p>
        : <div className="divide-y rounded-xl border">{(feed.items || []).map((i, n) => <div key={n} className="grid grid-cols-[auto_1fr] gap-x-3 p-3 text-sm sm:grid-cols-[110px_180px_1fr]"><span className="font-mono text-xs text-muted-foreground">{fmt(i.t)}</span><span className="font-medium">{i.where}</span><span className="col-span-2 sm:col-span-1">{i.url ? <a className="text-primary underline" href={i.url} target="_blank" rel="noopener noreferrer">{i.msg}</a> : i.msg}</span></div>)}</div>)}
      <p className="text-xs text-muted-foreground">Une mesure toutes les 5 minutes ; une panne n'est confirmée qu'après 2 mesures de suite en échec.</p>
    </div>
  );
}
