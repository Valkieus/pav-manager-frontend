# PAV Desktop — PAV Régie et PAV Manager (version complète)

Deux éditions de la même application de bureau : **PAV Régie** (outils des régisseurs) et **PAV Manager** (tout PAV Manager). `npm run dist:regie` / `npm run dist:complet` (Windows), macOS : voir `.github/workflows/desktop-mac.yml` (fabrication gratuite sur les Mac de GitHub, signature ad hoc).

## PAV Régie — application de bureau des régisseurs

Application Windows (.exe) qui reprend **tout ce qui existe déjà** pour les régisseurs dans PAV Manager :

| Zone | Contenu |
|---|---|
| **Régisseurs** (Ctrl+1) | Dashboard, Entrées / Sorties (séances), Stock & Inventaire, Contacts, Incidents, Notes, fournisseurs |
| **Parc matériel** (Ctrl+2) | Scan des QR codes (caméra ou lecteur USB), fiche + confirmation du n° de série, génération et impression d'étiquettes, suivi d'inventaire |
| **Exports et rapports** (Ctrl+3) | Excel mis en forme par domaine + classeur complet (7 feuilles), rapport d'inventaire imprimable / PDF |
| **Mon espace** (Ctrl+4) | Absences, sécurité, données personnelles |

Les données sont celles de PAV Manager (même serveur, même compte, mêmes droits). L'application ne contient **aucune base séparée** :
elle garde seulement une copie locale de lecture (IndexedDB) pour continuer à consulter sans réseau.

## Fonctions propres au bureau
- **Mode hors ligne (lecture)** : pastille « Connecté / Hors ligne · données du … » ; écritures refusées avec un message clair.
- **Fichier → Exporter la base locale (JSON)** (Ctrl+E) : sauvegarde de la dernière copie connue.
- **Excel** : `Stock`, `Parc (QR)`, `Séances`, `Incidents`, `Contacts`, `Fournisseurs`, `Synthèse` ; filtres, en-têtes figés, largeurs adaptées.
- **Rapport** : synthèse chiffrée, écarts de n° de série, jamais vérifiés, incidents ouverts, dernières séances → *Imprimer* ou *Enregistrer en PDF*.
- Caméra autorisée uniquement pour l'application ; liens externes ouverts dans le navigateur ; instance unique ; taille/position de fenêtre mémorisées.
- QR codes : l'adresse écrite dans les étiquettes reste celle de PAV Manager (un téléphone peut les scanner).

## Sécurité
Page isolée (contextIsolation, sandbox, CSP stricte), aucune API Node exposée à la page, API relayée par le processus principal (pas de CORS, pas d'adresse serveur dans la page), aucun secret embarqué.

## Fabriquer l'exécutable
```bash
cd desktop-regie
npm install
npm run dist          # → dist/PAV-Regie-<version>-portable.exe  (Windows 64 bits, un seul fichier)
npm start             # lancer en développement (Electron)
```
`build-tools/build-win.mjs` enchaîne : interface web en mode Régie → application Windows → icône/infos de version (sans Wine) → .exe portable.
`build-tools/mock-server.mjs` + `shots.cjs` : faux serveur de démonstration et captures d'écran (maquettes).

## Limites connues
- Le .exe n'est pas signé numériquement : Windows SmartScreen peut afficher « Windows a protégé votre ordinateur » → *Informations complémentaires* → *Exécuter quand même*.
- Le mode portable décompresse l'application à chaque lancement (quelques secondes) ; pas de mise à jour automatique.
- Hors ligne : lecture seule (aucune file d'écritures différées, pour ne jamais créer de modifications fantômes).
