import { useEffect, useState } from 'react';
import axios from 'axios';
import { toast } from 'sonner';
import { Mail } from 'lucide-react';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Badge } from '../../components/ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/card';
import { API } from './constants';

// Envoi d'e-mails (codes « mot de passe oublié », notifications) : quels transports sont prêts, et un test avec la réponse réelle du fournisseur.
// Super Admin uniquement.
export function EmailTestCard() {
  const [st, setSt] = useState(null);
  const [to, setTo] = useState('');
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { axios.get(`${API}/admin/email/status`).then((r) => setSt(r.data)).catch(() => setSt(false)); }, []);
  if (st === false) return null;
  const run = async () => {
    setBusy(true); setRes(null);
    try { const r = await axios.post(`${API}/admin/email/test`, { to: to.trim() || undefined }); setRes(r.data); } catch (e) { toast.error(e.response?.data?.detail || 'Erreur'); } finally { setBusy(false); }
  };
  return (
    <Card data-testid="email-test-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Mail className="w-5 h-5" /> Envoi d'e-mails</CardTitle>
        <CardDescription>Codes de mot de passe oublié et notifications. Un test montre la réponse exacte du fournisseur (Brevo en premier, SendGrid en secours).</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {st && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {st.enabled ? st.transports.map((t) => <Badge key={t}>{t}</Badge>) : <Badge variant="destructive">Aucun transport configuré</Badge>}
            {st.sender ? <span className="text-muted-foreground">Expéditeur : {st.sender}</span> : null}
          </div>
        )}
        <div className="flex gap-2">
          <Input value={to} onChange={(e) => setTo(e.target.value)} placeholder="Adresse de test (la vôtre par défaut)" autoCapitalize="none" data-testid="email-test-to" />
          <Button onClick={run} disabled={busy}>{busy ? 'Envoi…' : 'Envoyer un test'}</Button>
        </div>
        {res && (
          <ul className="text-sm space-y-1" data-testid="email-test-result">
            {res.results.length === 0 && <li className="text-destructive">Aucun transport n'est configuré sur le serveur (variables BREVO_API_KEY / BREVO_SENDER_EMAIL ou SENDGRID_*).</li>}
            {res.results.map((r) => <li key={r.transport} className={r.ok ? 'text-emerald-600' : 'text-destructive'}>{r.transport} : {r.ok ? `accepté, message envoyé à ${res.to}` : r.detail}</li>)}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
