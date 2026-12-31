import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Alert, AlertDescription } from '../components/ui/alert';
import { Loader2, LogIn, AlertCircle, Eye, EyeOff, ScanFace } from 'lucide-react';
import { passkeyLogin, passkeySupported, passkeyEnrolledHere, prefetchPasskeyOptions, isIOS } from '../lib/passkey';

// Lancement automatique de Face ID : une seule fois par chargement de page (la page de connexion peut être remontée
// plusieurs fois pendant le chargement de la session, ce qui ouvrait l'écran « passkey » deux fois).
let autoBiometricDone = false;

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, loginWithData } = useAuth();
  const [bioOk, setBioOk] = useState(false);

  const handleBiometric = async () => {
    setError('');
    setLoading(true);
    const t0 = Date.now();
    try {
      const data = await passkeyLogin();
      await loginWithData(data);
      const next = sessionStorage.getItem('post_login_next');
      navigate(['/sso-led', '/sso-academy', '/sso-songs'].includes(next) ? next : '/');
    } catch (err) {
      if (err?.name === 'NotAllowedError') {
        // Refus immédiat (moins d'une seconde) = le navigateur n'a pas reconnu le toucher ; plus tard = annulé par la personne.
        if (Date.now() - t0 < 1000) setError('Touchez à nouveau « Se connecter avec Face ID ».');
      } else {
        setError(err.response?.data?.detail || 'Face ID / empreinte indisponible : utilisez votre mot de passe');
      }
      prefetchPasskeyOptions('login').catch(() => {});  // nouveau défi prêt pour la prochaine tentative
    } finally {
      setLoading(false);
    }
  };
  const navigate = useNavigate();

  // Face ID / empreinte activé sur cet appareil : on le lance dès l'ouverture
  // de l'app (une seule fois). Si le navigateur exige un toucher, ou si la
  // personne annule, le bouton reste disponible.
  useEffect(() => {
    let cancelled = false;
    let timer = null;
    passkeySupported().then((ok) => {
      if (cancelled) return;
      const enrolled = ok && passkeyEnrolledHere();
      setBioOk(enrolled);
      if (!enrolled) return;
      prefetchPasskeyOptions('login').catch(() => {});  // défi demandé à l'avance : au toucher, Face ID s'ouvre sans attendre le serveur
      // iPhone / iPad : Safari refuse Face ID sans toucher ; pas de lancement automatique, le bouton est là.
      if (autoBiometricDone || isIOS()) return;
      // Petit délai : si la page de connexion est remontée aussitôt (chargement de session, double rendu), le
      // lancement de cette instance est annulé et seule la dernière ouvre l'écran Face ID — jamais deux.
      timer = setTimeout(() => {
        if (cancelled || autoBiometricDone || document.visibilityState === 'hidden') return;
        // Un rechargement de page (mise à jour de l'app) ne doit pas relancer Face ID dans les 30 secondes.
        let last = 0;
        try { last = Number(sessionStorage.getItem('pav_bio_auto_at') || 0); } catch (e) { /* ignore */ }
        if (Date.now() - last < 30000) return;
        try { sessionStorage.setItem('pav_bio_auto_at', String(Date.now())); } catch (e) { /* ignore */ }
        autoBiometricDone = true;
        handleBiometric();
      }, 350);
    });
    // Retour sur l'app (après un moment en arrière-plan) : défi rafraîchi s'il est trop ancien.
    const onVisible = () => { if (document.visibilityState === 'visible' && passkeyEnrolledHere()) prefetchPasskeyOptions('login').catch(() => {}); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { cancelled = true; if (timer) clearTimeout(timer); document.removeEventListener('visibilitychange', onVisible); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(username, password);
      const next = sessionStorage.getItem('post_login_next');
      navigate(['/sso-led', '/sso-academy', '/sso-songs'].includes(next) ? next : '/');
    } catch (err) {
      setError(err.response?.data?.detail || 'Erreur de connexion');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-primary/10 rounded-full blur-3xl" />
      </div>

      <Card className="w-full max-w-md relative animate-fadeIn" data-testid="login-card">
        <CardHeader className="text-center space-y-4">
          <div className="mx-auto w-20 h-20 rounded-2xl bg-black flex items-center justify-center shadow-lg overflow-hidden">
            <img src="/logo.png" alt="PAV" className="w-16 h-16 object-contain" />
          </div>
          <div>
            <CardTitle className="text-2xl">{process.env.REACT_APP_REGIE === "1" ? "PAV Régie" : "PAV Manager"}</CardTitle>
            <CardDescription className="mt-2">
              Système de gestion du département PAV
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent>
          {bioOk && (
            <div className="mb-4 space-y-3">
              <Button type="button" onClick={handleBiometric} disabled={loading} className="w-full h-12 btn-press shadow-lg shadow-primary/20" data-testid="login-biometric">
                <ScanFace className="w-5 h-5 mr-2" /> Se connecter avec Face ID / empreinte
              </Button>
              <p className="text-center text-xs text-muted-foreground">ou avec votre mot de passe :</p>
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <Alert variant="destructive" className="animate-fadeIn">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="space-y-2">
              <Label htmlFor="username">Identifiant</Label>
              <Input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                placeholder="Entrez votre identifiant"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                disabled={loading}
                data-testid="login-username"
                className="h-11"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Mot de passe</Label>
              <div className="relative">
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Entrez votre mot de passe"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                  data-testid="login-password"
                  className="h-11 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button 
              type="submit" 
              className="w-full h-11 btn-press shadow-lg shadow-primary/20" 
              disabled={loading}
              data-testid="login-submit"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Connexion...
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4 mr-2" />
                  Se connecter
                </>
              )}
            </Button>
          </form>

          <p className="text-center text-sm mt-4">
            <Link to="/mot-de-passe-oublie" className="text-primary hover:underline" data-testid="login-forgot">Mot de passe oublié ?</Link>
          </p>

          <p className="text-center text-sm mt-4">
            <Link to="/inscription" className="text-primary hover:underline">
              Vous êtes technicien et n'avez pas encore de compte ? Créer mon compte
            </Link>
          </p>

          <p className="text-center text-xs text-muted-foreground mt-3">
            Production Audiovisuelle - Gestion Technique
          </p>
          <p className="text-center text-xs text-muted-foreground mt-1">
            <Link to="/confidentialite" className="hover:underline">Politique de confidentialité (RGPD)</Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
