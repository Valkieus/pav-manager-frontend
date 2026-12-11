import { useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Database, Download } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/card';
import { API } from './constants';

const gb = (b) => `${(b / 1e9).toFixed(2)} Go`;

// Stockage B2 réellement facturé (toutes versions) : un fichier supprimé garde sa place tant que le cycle de vie est « Keep all versions ».
// Lecture seule : aucune suppression, aucun changement de réglage.
export function B2VersionsCard() {
  const [r, setR] = useState(null);
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try { setR((await axios.get(`${API}/admin/infra/b2-versions`)).data); } catch (e) { toast.error(e.response?.data?.detail || 'Erreur'); } finally { setBusy(false); }
  };
  const csv = () => {
    const rows = ['nom,taille_octets,supprime_le', ...(r?.deleted_files || []).map((d) => `${d.key},${d.size},${d.deleted_at || ''}`)];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([rows.join('\n')], { type: 'text/csv' })); a.download = 'b2-fichiers-supprimes.csv'; a.click();
  };
  return (
    <Card data-testid="b2-versions-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Database className="w-5 h-5" /> Stockage B2 facturé</CardTitle>
        <CardDescription>Le plafond gratuit de 10 Go compte TOUTES les versions, y compris les fichiers supprimés. Lecture seule.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Button onClick={run} disabled={busy}>{busy ? 'Analyse…' : 'Analyser le bucket principal'}</Button>
        {r && (
          <div className="text-sm space-y-1" data-testid="b2-versions-result">
            <p><b>{gb(r.billable_bytes)}</b> facturables{r.partial ? ' (analyse partielle)' : ''} — bucket {r.bucket}</p>
            <p>Fichiers actuels : {r.current.files} ({gb(r.current.bytes)})</p>
            <p>Anciennes versions : {r.older_versions.files} ({gb(r.older_versions.bytes)})</p>
            <p>Supprimés mais encore stockés : {r.deleted_still_stored.files} ({gb(r.deleted_still_stored.bytes)})</p>
            <Button variant="outline" size="sm" onClick={csv} disabled={!r.deleted_files.length}><Download className="w-4 h-4 mr-1" /> Liste des fichiers supprimés (CSV)</Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
