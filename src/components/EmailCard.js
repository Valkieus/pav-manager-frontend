import { useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Mail, Loader2 } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Mon e-mail (Mon espace → Sécurité) : c'est l'adresse qui reçoit le code « mot de passe oublié » sur tous les sites.
export default function EmailCard() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await axios.put(`${API}/me/email`, { email, password });
      setHint(r.data.email_hint || ""); setPassword("");
      toast.success("Adresse e-mail enregistrée");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Erreur");
    } finally { setBusy(false); }
  };
  return (
    <Card data-testid="email-card">
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><Mail className="w-5 h-5" /> Mon e-mail</CardTitle>
        <CardDescription>Cette adresse reçoit le code si vous oubliez votre mot de passe (PAV Manager, CEC Songs, Academy, Éléments LED).{hint ? ` Enregistrée : ${hint}.` : ""}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-3">
          <div className="space-y-1"><Label htmlFor="me-email">Adresse e-mail</Label>
            <Input id="me-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required data-testid="me-email" /></div>
          <div className="space-y-1"><Label htmlFor="me-email-pw">Mot de passe actuel (pour confirmer)</Label>
            <Input id="me-email-pw" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
          <Button type="submit" disabled={busy || !email || !password}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : "Enregistrer mon e-mail"}</Button>
        </form>
      </CardContent>
    </Card>
  );
}
