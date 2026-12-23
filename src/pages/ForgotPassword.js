import { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Loader2, KeyRound, CheckCircle2, XCircle } from 'lucide-react';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Retour visuel net après chaque action : vert avec coche = réussi, rouge = refusé (et pourquoi).
function Banner({ kind, children }) {
  const ok = kind === 'ok';
  const Icon = ok ? CheckCircle2 : XCircle;
  return (
    <div role={ok ? 'status' : 'alert'} className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${ok ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-600' : 'border-destructive/50 bg-destructive/10 text-destructive'}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" /><div>{children}</div>
    </div>
  );
}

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
  const [contact, setContact] = useState('');
  const [note, setNote] = useState('');
  const [notice, setNotice] = useState('');
  const [mail, setMail] = useState('');
  const [err, setErr] = useState('');

  const run = async (fn) => {
    setBusy(true); setErr('');
    try { await fn(); } catch (e) { setErr(e.response?.data?.detail || 'Une erreur est survenue, réessayez.'); } finally { setBusy(false); }
  };
  const search = (e) => { e.preventDefault(); run(async () => { const r = await axios.post(`${API}/auth/forgot-password/lookup`, { query: identifier }); if (!r.data.candidates.length) throw { response: { data: { detail: "Aucun compte trouvé. Vérifiez l'orthographe ou essayez avec votre identifiant." } } }; setCands(r.data.candidates); setStep(15); }); };
  const choose = (c) => run(async () => { const r = await axios.post(`${API}/auth/forgot-password`, { ref: c.ref }); setRef(c.ref); if (r.data.channel === 'send_failed') setNotice(r.data.message);
    if (r.data.channel === 'email') { setMsg(`Un code à 6 chiffres vient d'être envoyé à ${r.data.masked_email} (valable 15 minutes).`); setStep(2); } else setStep(5); });
  const sendToMail = (e) => { e.preventDefault(); setNotice(''); run(async () => { const r = await axios.post(`${API}/auth/forgot-password`, { ref, email: mail }); if (r.data.channel === 'email') { setMsg(`Un code à 6 chiffres vient d'être envoyé à ${r.data.masked_email} (valable 15 minutes).`); setStep(2); } else { setNotice(r.data.message || ''); } }); };
  const askHelp = (e) => { e.preventDefault(); run(async () => { const r = await axios.post(`${API}/auth/forgot-password/request`, { ref, contact, note }); setMsg(r.data.message); setStep(4); }); };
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
              <div className="space-y-2"><Label htmlFor="fp-id">Identification de votre compte</Label>
                <p className="text-xs text-muted-foreground">Votre nom ou votre identifiant. L'adresse e-mail qui reçoit le code vous sera demandée à l'étape suivante.</p>
                <Input id="fp-id" placeholder="Nom ou identifiant" value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoCapitalize="none" required data-testid="forgot-identifier" /></div>
              <Button type="submit" className="w-full" disabled={busy}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Rechercher mon compte'}</Button>
              
            </form>
          )}
          {step === 15 && (
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground">Est-ce bien vous ? Touchez votre compte.</p>
              {cands.map((c) => (
                <button key={c.ref} type="button" onClick={() => choose(c)} disabled={busy} className="w-full text-left rounded-lg border p-3 hover:bg-accent" data-testid="forgot-candidate">
                  <span className="font-medium">{c.label}</span><br />
                  <span className="text-xs text-muted-foreground">{c.email_hint ? `Code envoyé à ${c.email_hint}` : "Pas d'e-mail : vous pourrez demander de l'aide au Super Admin"}</span>
                </button>
              ))}
            </div>
          )}
          {step === 4 && <Banner kind="ok">{msg}</Banner>}
          {step === 5 && (
            <div className="space-y-4" data-testid="forgot-help">
            {notice && <Banner kind="err">{notice}</Banner>}
            <form onSubmit={sendToMail} className="space-y-3" data-testid="forgot-tomail">
              <p className="text-sm font-medium">Recevoir le code par e-mail</p>
              <div className="space-y-1"><Label htmlFor="fp-mail">Votre adresse e-mail</Label>
                <Input id="fp-mail" type="email" autoComplete="email" value={mail} onChange={(e) => setMail(e.target.value)} data-testid="forgot-mail" /></div>
              <Button type="submit" className="w-full" disabled={busy || !mail}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Recevoir mon code'}</Button>
            </form>
            <p className="text-center text-xs text-muted-foreground">ou, si vous n'avez pas d'adresse utilisable :</p>
            <form onSubmit={askHelp} className="space-y-4">
              <p className="text-sm text-muted-foreground">{notice ? '' : "Aucun e-mail utilisable n'est enregistré sur ce compte. "}Laissez un moyen de vous joindre : le Super Admin reviendra vers vous.</p>
              <div className="space-y-2"><Label htmlFor="fp-contact">Votre e-mail ou téléphone</Label>
                <Input id="fp-contact" value={contact} onChange={(e) => setContact(e.target.value)} autoCapitalize="none" maxLength={120} data-testid="forgot-contact" /></div>
              <div className="space-y-2"><Label htmlFor="fp-note">Un mot pour le Super Admin (facultatif)</Label>
                <Input id="fp-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} /></div>
              <Button type="submit" variant="outline" className="w-full" disabled={busy}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Envoyer ma demande au Super Admin'}</Button>
            </form>
            </div>
          )}
          {step === 2 && (
            <form onSubmit={reset} className="space-y-4">
              <Banner kind="ok">{msg}</Banner>
              <div className="space-y-2"><Label htmlFor="fp-code">Code à 6 chiffres</Label>
                <Input id="fp-code" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} required data-testid="forgot-code" /></div>
              <div className="space-y-2"><Label htmlFor="fp-pw">Nouveau mot de passe</Label>
                <Input id="fp-pw" type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} required data-testid="forgot-password" /></div>
              <Button type="submit" className="w-full" disabled={busy || code.length !== 6}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Changer le mot de passe'}</Button>
              <button type="button" className="w-full text-xs text-primary hover:underline" onClick={() => setStep(5)} data-testid="forgot-no-code">Je ne reçois pas le code ou je n'ai plus accès à cet e-mail</button>
            </form>
          )}
          {step === 3 && <Banner kind="ok">{msg}</Banner>}
          {err && <div className="mt-3"><Banner kind="err">{err}</Banner></div>}
          <p className="text-center text-sm mt-6"><Link to="/login" className="text-primary hover:underline">Retour à la connexion</Link></p>
        </CardContent>
      </Card>
    </div>
  );
}
