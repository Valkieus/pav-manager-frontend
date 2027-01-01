import { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "sonner";
import { Download, Monitor, Apple, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "../components/ui/button";
import { API } from "./parc/shared";

// Téléchargement des applications de bureau PAV (Windows / Mac). Les liens sont signés et valables quelques minutes (voir le serveur PAV).
const mb = (n) => (n ? `${Math.round(n / 1048576)} Mo` : "");
const GROUPS = [
  { title: "PAV Manager — version complète", desc: "Tout PAV Manager dans une application de bureau : planning, effectif, régisseurs, parc matériel, documents… avec mode hors ligne en lecture.", keys: ["ios","win-complet", "mac-arm64", "mac-x64"] },
  { title: "DigiView", desc: "Projection, chants, Bible et médias. Installation ou mise à jour.", keys: ["digiview"] },
  { title: "PAV Régie — régisseurs", desc: "L'essentiel des régisseurs : stock, entrées / sorties (synchronisées avec l'iPad), parc matériel et QR codes, exports Excel et rapports.", keys: ["win-regie"] },
];

export default function Applications() {
  const [data,setData] = useState(null);
  const [busy,setBusy] = useState("");
  const [selected,select] = useState("");
  const [password,setPassword] = useState("");
  const [confirm,setConfirm] = useState("");
  const reset = key => {select(key); setPassword(""); setConfirm("");};
  const load = () => axios.get(API+"/downloads").then(r=>setData(r.data)).catch(()=>setData({items:[],error:true}));
  useEffect(()=>{void load();},[]);
  const save = selected==="admin";
  async function submit(e){
    e.preventDefault();
    if(busy||!selected)return;
    if(save && password!==confirm)return toast.error("Les mots de passe diffèrent.");
    setBusy(selected);
    try{
      if(save){
        await axios.put(API+"/downloads/password",{password});
        reset(""); await load(); toast.success("Mot de passe commun enregistré.");
      }else{
        const r=await axios.post(API+"/downloads/"+selected+"/link",{password});
        reset("");window.location.assign(r.data.url);
      }
    }catch(err){
      const detail=err.response?.data?.detail;
      toast.error(typeof detail==="string"?detail:"Action impossible. Réessaie plus tard.");
    }finally{setBusy("");}
  }
  const by=Object.fromEntries((data?.items||[]).map(i=>[i.key,i]));
  const form=<form onSubmit={submit} className="space-y-3 rounded-xl border p-4">
    <h3 className="font-semibold">{save?"Mot de passe commun aux applications":"Déverrouiller "+(by[selected]?.name||"")}</h3>
    <input className="block border rounded bg-background p-2 w-full" aria-label="Mot de passe" type="password" autoComplete={save?"new-password":"off"} placeholder={save?"12 caractères minimum":"Mot de passe de téléchargement"} required minLength={save?12:1} value={password} onChange={e=>setPassword(e.target.value)}/>
    {save&&<input className="block border rounded bg-background p-2 w-full" type="password" aria-label="Confirmation" placeholder="Confirmer" autoComplete="new-password" value={confirm} onChange={e=>setConfirm(e.target.value)} required/>}
    <Button disabled={!!busy}>{save?"Enregistrer":"Continuer"}</Button> <Button type="button" disabled={!!busy} variant="outline" onClick={()=>reset("")}>Annuler</Button>
  </form>;
  return <div className="mx-auto max-w-4xl space-y-6 p-4" data-testid="applications">
    <h1 className="font-bold text-2xl">Applications</h1>
    <p>Les téléchargements sont protégés par un mot de passe commun, distinct de ton compte PAV.</p>
    {!data?<Loader2 className="animate-spin"/>:data.error?<Button onClick={load}>Réessayer</Button>:!data.configured&&<p>Le propriétaire doit encore activer les téléchargements.</p>}
    {data?.owner&&(save?form:<Button onClick={()=>reset("admin")} disabled={!!busy}>Définir ou changer le mot de passe</Button>)}
    {GROUPS.map(g=><section key={g.title} className="rounded-xl border bg-card p-4 space-y-3">
      <h2 className="font-semibold">{g.title}</h2><p className="text-sm text-muted-foreground">{g.desc}</p>
      <div className="grid gap-2 sm:grid-cols-2">{g.keys.map(k=>{
        const i=by[k],platform=i?.platform||({ios:"iOS","mac-arm64":"Mac Apple Silicon","mac-x64":"Mac Intel"}[k]||"Windows");
        return <Button key={k} variant="outline" className="h-auto justify-start gap-2 whitespace-normal" disabled={!!busy||!data?.configured||!i} onClick={()=>reset(k)} data-testid={"dl-"+k}>
        {platform==="Windows"?<Monitor/>:<Apple/>}{platform} · {i?<><Download/>{mb(i.size)} Déverrouiller</>:"Indisponible"}</Button>;
      })}</div>
      {g.keys.includes(selected)&&form}
    </section>)}
    <p className="flex gap-2 text-sm"><ShieldCheck/>Vérifie la provenance du fichier avant de lancer une installation. Les liens Apple restent soumis aux règles de distribution d’Apple.</p>
  </div>;
}
