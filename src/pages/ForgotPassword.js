import { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Loader2, KeyRound } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Mot de passe oublié : un code à 6 chiffres est envoyé par e-mail (valable 15 min) ; même compte pour tous les sites.
export default function ForgotPassword() {
  const [step, setStep] = useState(1);
  const [cands, setCands] = useState([]);
  const [ref, setRef] = useState(null);
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [pw, setPw] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const run = async (fn) => {
    setBusy(true); setErr('');
    try { await fn(); } catch (e) { setErr(e.response?.data?.detail || 'Une erreur est survenue, réessayez.'); } finally { setBusy(false); }
  };
  const search = (e) => { e.preventDefault(); run(async () => { const r = await axios.post(`${API}/auth/forgot-password/lookup`, { query: identifier }); if (!r.data.candidates.length) throw { response: { data: { detail: "Aucun compte trouvé. Vérifiez l'orthographe ou essayez avec votre identifiant." } } }; setCands(r.data.candidates); setStep(15); }); };
  const choose = (c) => run(async () => { const r = await axios.post(`${API}/auth/forgot-password`, { ref: c.ref }); setRef(c.ref); setMsg(r.data.channel === 'email' ? `Un code à 6 chiffres vient d'être envoyé à ${r.data.masked_email} (valable 15 minutes).` : r.data.message); setStep(r.data.channel === 'email' ? 2 : 4); });
  const reset = (e) => { e.preventDefault(); run(async () => { const r = await axios.post(`${API}/auth/reset-password`, { ref, code, new_password: pw }); setMsg(r.data.message); setStep(3); }); };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <KeyRound className="w-8 h-8 mx-auto text-primary" />
          <CardTitle>Mot de passe oublié</CardTitle>
          <CardDescription>Valable pour PAV Manager, CEC Songs, Academy et Éléments LED (un seul compte).</CardDescription>
        </CardHeader>
        <CardContent>
          {step === 1 && (
            <form onSubmit={search} className="space-y-4">
              <div className="space-y-2"><Label htmlFor="fp-id">Identifiant, e-mail ou nom</Label>
                <Input id="fp-id" value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoCapitalize="none" required data-testid="forgot-identifier" /></div>
              <Button type="submit" className="w-full" disabled={busy}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Rechercher mon compte'}</Button>
              
            </form>
          )}
          {step === 15 && (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Est-ce bien vous ? Touchez votre compte.</p>
              {cands.map((c) => (
                <button key={c.ref} type="button" onClick={() => choose(c)} disabled={busy} className="w-full text-left rounded-lg border p-3 hover:bg-accent" data-testid="forgot-candidate">
                  <span className="font-medium">{c.label}</span><br />
                  <span className="text-xs text-muted-foreground">{c.email_hint ? `Code envoyé à ${c.email_hint}` : "Pas d'e-mail : un administrateur sera prévenu"}</span>
                </button>
              ))}
            </div>
          )}
          {step === 4 && <p className="text-sm text-center">{msg}</p>}
          {step === 2 && (
            <form onSubmit={reset} className="space-y-4">
              <p className="text-sm text-muted-foreground">{msg}</p>
              <div className="space-y-2"><Label htmlFor="fp-code">Code à 6 chiffres</Label>
                <Input id="fp-code" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} required data-testid="forgot-code" /></div>
              <div className="space-y-2"><Label htmlFor="fp-pw">Nouveau mot de passe</Label>
                <Input id="fp-pw" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} required data-testid="forgot-password" /></div>
              <Button type="submit" className="w-full" disabled={busy || code.length !== 6}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Changer le mot de passe'}</Button>
            </form>
          )}
          {step === 3 && <p className="text-sm text-center">{msg}</p>}
          {err && <p className="text-sm text-destructive mt-3" role="alert">{err}</p>}
          <p className="text-center text-sm mt-6"><Link to="/login" className="text-primary hover:underline">Retour à la connexion</Link></p>
        </CardContent>
      </Card>
    </div>
  );
}
