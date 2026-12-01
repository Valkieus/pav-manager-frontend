import { useEffect, useState } from 'react';
import axios from 'axios';
import { Checkbox } from '../../components/ui/checkbox';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '../../components/ui/select';
import { Label } from '../../components/ui/label';
import { API } from './constants';

// CEC Songs : entités (répertoires) et rôles. Les entités et les rôles viennent du serveur (créés dans l'administration de CEC Songs),
// donc toute nouvelle entité apparaît ici sans rien modifier.
let cache = null;
export function useSongsEntities() {
  const [data, setData] = useState(cache);
  useEffect(() => {
    if (cache) return;
    let off = false;
    axios.get(`${API}/songs/entities-lite`).then((r) => { cache = r.data; if (!off) setData(r.data); }).catch(() => {});
    return () => { off = true; };
  }, []);
  return data;
}

// Bloc « CEC Songs » du formulaire de groupe : accès au site, administration, répertoires (entités) et rôle donnés aux membres.
export function GroupSongsBlock({ permissions, onChange }) {
  const data = useSongsEntities();
  if (!data) return null;
  const has = (k) => permissions.includes(k);
  const toggle = (k) => onChange(has(k) ? permissions.filter((p) => p !== k) : [...permissions, k]);
  const roleKey = (data.roles || []).map((r) => data.role_prefix + r.key).find(has) || '';
  const setRole = (key) => onChange([...permissions.filter((p) => !p.startsWith(data.role_prefix)), ...(key ? [key] : [])]);
  return (
    <div className="rounded-lg border p-3 space-y-3" data-testid="group-songs-block">
      <p className="text-xs font-medium">CEC Songs (répertoires de chants)</p>
      <div className="flex flex-wrap gap-4">
        <label className="flex items-center gap-2 cursor-pointer text-sm"><Checkbox checked={has('songs.access')} onCheckedChange={() => toggle('songs.access')} /><span className="text-muted-foreground">Accès au site</span></label>
        <label className="flex items-center gap-2 cursor-pointer text-sm"><Checkbox checked={has('songs.admin')} onCheckedChange={() => toggle('songs.admin')} /><span className="text-muted-foreground">Administration de CEC Songs</span></label>
      </div>
      <div>
        <p className="text-xs text-muted-foreground mb-1">Répertoires (entités) que les membres de ce groupe voient — en plus de ceux que ces entités « voient » (ex. Chartres voit Blanc-Mesnil)</p>
        <div className="flex flex-wrap gap-4">
          {(data.entities || []).map((e) => (
            <label key={e.slug} className="flex items-center gap-2 cursor-pointer text-sm">
              <Checkbox checked={has(data.entity_prefix + e.slug)} onCheckedChange={() => toggle(data.entity_prefix + e.slug)} />
              <span className="text-muted-foreground">{e.name}</span>
            </label>
          ))}
        </div>
      </div>
      <div className="max-w-xs">
        <Label className="text-xs text-muted-foreground">Rôle dans ces répertoires</Label>
        <Select value={roleKey || 'none'} onValueChange={(v) => setRole(v === 'none' ? '' : v)}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Lecteur (consultation)</SelectItem>
            {(data.roles || []).map((r) => <SelectItem key={r.key} value={data.role_prefix + r.key}>{r.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

// Champs « CEC Songs » du formulaire d'un compte de l'équipe : entité personnelle et rôle personnel (s'ajoutent à ce que donnent les groupes).
export function UserSongsFields({ form, setForm }) {
  const data = useSongsEntities();
  if (!data) return null;
  return (
    <div className="rounded-lg border p-3 space-y-2" data-testid="user-songs-entity">
      <p className="text-xs font-medium">CEC Songs — répertoire et rôle de cette personne</p>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs text-muted-foreground">Entité (répertoire)</Label>
          <Select value={form.songs_entity_id || 'none'} onValueChange={(v) => setForm({ ...form, songs_entity_id: v === 'none' ? '' : v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Par défaut (Blanc-Mesnil) ou selon ses groupes</SelectItem>
              {(data.entities || []).map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs text-muted-foreground">Rôle</Label>
          <Select value={form.songs_role || 'none'} onValueChange={(v) => setForm({ ...form, songs_role: v === 'none' ? '' : v })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">Lecteur (ou selon ses groupes)</SelectItem>
              {(data.roles || []).map((r) => <SelectItem key={r.key} value={r.key}>{r.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      <p className="text-xs text-muted-foreground">Les groupes (Groupes &amp; Droits → bloc « CEC Songs ») peuvent aussi donner des répertoires et un rôle ; le meilleur rôle s'applique.</p>
    </div>
  );
}
