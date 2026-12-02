import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../../components/ui/dialog';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Checkbox } from '../../components/ui/checkbox';
import { Loader2, ArrowUp, ArrowDown, Plus, Trash2, Copy, Eye, Pencil, Radio } from 'lucide-react';
import { API, OrgChart } from './widgets';

// Versions de l'organigramme (Super Admin) : choisir celle qui est en ligne pour tout le monde, en créer, en garder en brouillon.
const fmt = (d) => (d ? new Date(d).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');

// ---- éditeur d'arbre : chaque tuile a un nom, un texte en italique (responsable), une option « tuile latérale », et des boutons de déplacement
const getAt = (tree, path) => path.reduce((n, i) => n.children[i], tree);
const mutate = (tree, fn) => { const t = JSON.parse(JSON.stringify(tree)); fn(t); return t; };

function NodeEditor({ node, path, tree, setTree }) {
  const isRoot = path.length === 0;
  const parentPath = path.slice(0, -1);
  const idx = path[path.length - 1];
  const siblings = isRoot ? 1 : getAt(tree, parentPath).children.length;
  const set = (patch) => setTree(mutate(tree, (t) => Object.assign(getAt(t, path), patch)));
  const move = (d) => setTree(mutate(tree, (t) => { const arr = getAt(t, parentPath).children; const [x] = arr.splice(idx, 1); arr.splice(idx + d, 0, x); }));
  const remove = () => { if (window.confirm(`Supprimer la tuile « ${node.name} » et tout ce qu'elle contient ?`)) setTree(mutate(tree, (t) => { getAt(t, parentPath).children.splice(idx, 1); })); };
  const add = () => setTree(mutate(tree, (t) => { const n = getAt(t, path); n.children = n.children || []; n.children.push({ name: 'NOUVELLE TUILE', children: [] }); }));
  return (
    <div className={isRoot ? '' : 'ml-4 pl-3 border-l'}>
      <div className="flex flex-wrap items-center gap-2 py-1">
        <Input className="h-8 w-44" value={node.name} onChange={(e) => set({ name: e.target.value })} aria-label="Nom de la tuile" />
        <Input className="h-8 w-52" value={node.responsable || ''} onChange={(e) => set({ responsable: e.target.value })} placeholder="Texte sous le nom" aria-label="Texte sous le nom" />
        {!isRoot && (
          <label className="flex items-center gap-1 text-xs text-muted-foreground cursor-pointer" title="La tuile pend à un trait à côté du parent, au-dessus des autres">
            <Checkbox checked={!!node.side} onCheckedChange={(v) => set({ side: !!v })} /> latérale
          </label>
        )}
        {!isRoot && <Button type="button" size="icon" variant="ghost" className="h-7 w-7" disabled={idx === 0} onClick={() => move(-1)} aria-label="Monter"><ArrowUp className="w-4 h-4" /></Button>}
        {!isRoot && <Button type="button" size="icon" variant="ghost" className="h-7 w-7" disabled={idx === siblings - 1} onClick={() => move(1)} aria-label="Descendre"><ArrowDown className="w-4 h-4" /></Button>}
        <Button type="button" size="icon" variant="ghost" className="h-7 w-7" onClick={add} aria-label="Ajouter une tuile dessous"><Plus className="w-4 h-4" /></Button>
        {!isRoot && <Button type="button" size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={remove} aria-label="Supprimer"><Trash2 className="w-4 h-4" /></Button>}
      </div>
      {(node.children || []).map((c, i) => <NodeEditor key={i} node={c} path={[...path, i]} tree={tree} setTree={setTree} />)}
    </div>
  );
}

export function OrgVersionsDialog({ open, onOpenChange, onLiveChange }) {
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(null);        // version affichée en aperçu
  const [edit, setEdit] = useState(null);              // { id, name, structure }
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try { setVersions((await axios.get(`${API}/organigramme/versions`)).data.versions); }
    catch (e) { toast.error(e.response?.data?.detail || 'Chargement impossible'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { if (open) { load(); setPreview(null); setEdit(null); } }, [open, load]);

  const run = async (fn, ok) => {
    setBusy(true);
    try { await fn(); if (ok) toast.success(ok); await load(); }
    catch (e) { toast.error(e.response?.data?.detail || 'Action impossible'); }
    finally { setBusy(false); }
  };
  const publish = (v) => {
    if (!window.confirm(`Mettre « ${v.name} » en ligne ? Tout le monde verra cet organigramme. La version actuellement en ligne passe en brouillon.`)) return;
    run(async () => { const r = await axios.post(`${API}/organigramme/versions/${v.id}/publish`); onLiveChange?.(r.data.structure); }, 'Version mise en ligne');
  };
  const duplicate = (v) => run(() => axios.post(`${API}/organigramme/versions`, { name: `${v.name} (copie)`, from_id: v.id }), 'Version dupliquée');
  const remove = (v) => { if (window.confirm(`Supprimer la version « ${v.name} » ?`)) run(() => axios.delete(`${API}/organigramme/versions/${v.id}`), 'Version supprimée'); };
  const create = () => {
    const name = window.prompt('Nom de la nouvelle version (copie de la version en ligne) :', 'Nouvelle version');
    if (name) run(() => axios.post(`${API}/organigramme/versions`, { name }), 'Version créée (brouillon)');
  };
  const save = () => run(async () => {
    const r = await axios.put(`${API}/organigramme/versions/${edit.id}`, { name: edit.name, structure: edit.structure });
    if (versions.find((v) => v.id === edit.id)?.status === 'live') onLiveChange?.(edit.structure);
    setEdit(null); return r;
  }, 'Version enregistrée');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto" data-testid="org-versions-dialog">
        <DialogHeader>
          <DialogTitle>Versions de l'organigramme</DialogTitle>
          <DialogDescription>Une seule version est « en ligne » (visible de tous). Les autres sont des brouillons : modifiez-les, prévisualisez-les, puis mettez en ligne celle que vous voulez.</DialogDescription>
        </DialogHeader>

        {edit ? (
          <div className="space-y-3">
            <Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} aria-label="Nom de la version" className="max-w-md" />
            <div className="rounded-lg border p-3 overflow-x-auto"><NodeEditor node={edit.structure} path={[]} tree={edit.structure} setTree={(t) => setEdit({ ...edit, structure: t })} /></div>
            <div className="rounded-lg border"><OrgChart data={edit.structure} allowedNodes={[]} /></div>
            <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setEdit(null)}>Annuler</Button><Button onClick={save} disabled={busy}>{busy && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}Enregistrer</Button></div>
          </div>
        ) : (
          <div className="space-y-3">
            {loading && <Loader2 className="w-5 h-5 animate-spin text-primary" />}
            <ul className="space-y-2">
              {versions.map((v) => (
                <li key={v.id} className="rounded-lg border p-3 flex flex-wrap items-center gap-2" data-testid="org-version-row">
                  <div className="flex-1 min-w-[200px]">
                    <p className="font-medium">{v.name} {v.status === 'live' ? <Badge className="ml-1 bg-emerald-600">En ligne</Badge> : <Badge variant="secondary" className="ml-1">Brouillon</Badge>}</p>
                    <p className="text-xs text-muted-foreground">Modifiée le {fmt(v.updated_at)}{v.updated_by ? ` · ${v.updated_by}` : ''}</p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => setPreview(preview?.id === v.id ? null : v)}><Eye className="w-4 h-4 mr-1" />Aperçu</Button>
                  <Button size="sm" variant="outline" onClick={() => setEdit({ id: v.id, name: v.name, structure: JSON.parse(JSON.stringify(v.structure)) })}><Pencil className="w-4 h-4 mr-1" />Modifier</Button>
                  <Button size="sm" variant="outline" onClick={() => duplicate(v)} disabled={busy}><Copy className="w-4 h-4 mr-1" />Dupliquer</Button>
                  {v.status !== 'live' && <Button size="sm" onClick={() => publish(v)} disabled={busy}><Radio className="w-4 h-4 mr-1" />Mettre en ligne</Button>}
                  {v.status !== 'live' && <Button size="sm" variant="ghost" className="text-destructive" onClick={() => remove(v)} disabled={busy}><Trash2 className="w-4 h-4" /></Button>}
                  {preview?.id === v.id && <div className="w-full rounded-lg border mt-2"><OrgChart data={v.structure} allowedNodes={[]} /></div>}
                </li>
              ))}
            </ul>
            <Button onClick={create} disabled={busy}><Plus className="w-4 h-4 mr-1" />Nouvelle version</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
