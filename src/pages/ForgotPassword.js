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
  const ask = (e) => { e.preventDefault(); run(async () => { const r = await axios.post(`${API}/auth/forgot-password`, { identifier }); setMsg(r.data.message); setStep(2); }); };
  const reset = (e) => { e.preventDefault(); run(async () => { const r = await axios.post(`${API}/auth/reset-password`, { identifier, code, new_password: pw }); setMsg(r.data.message); setStep(3); }); };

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
            <form onSubmit={ask} className="space-y-4">
              <div className="space-y-2"><Label htmlFor="fp-id">Identifiant ou e-mail</Label>
                <Input id="fp-id" value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoCapitalize="none" required data-testid="forgot-identifier" /></div>
              <Button type="submit" className="w-full" disabled={busy}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Recevoir un code par e-mail'}</Button>
              <p className="text-xs text-muted-foreground">Pas d'e-mail enregistré sur le compte ? Demandez à un administrateur de réinitialiser votre mot de passe : votre demande lui sera visible.</p>
            </form>
          )}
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
