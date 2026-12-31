// Les deux éditions de l'application de bureau.
export const EDITIONS = {
  regie: { id: "regie", name: "PAV Régie", exe: "PAV-Regie", appId: "fr.pav.regie", tagline: "Application des régisseurs", env: { REACT_APP_REGIE: "1" }, home: "/logistique",
    menu: [["Logistique (régisseurs)", "/logistique"], ["Parc matériel (QR codes)", "/parc-materiel"], ["Exports et rapports", "/exports"], ["Mon espace", "/mon-espace"]] },
  complet: { id: "complet", name: "PAV Manager", exe: "PAV-Manager", appId: "fr.pav.manager", tagline: "Gestion technique — version complète", env: { REACT_APP_DESKTOP: "1" }, home: "/",
    menu: [["Tableau de bord", "/"], ["Planning", "/planning"], ["Effectif", "/effectif"], ["Régisseurs", "/logistique"], ["Parc matériel (QR codes)", "/parc-materiel"], ["Documents", "/documents"], ["Mon espace", "/mon-espace"]] },
};
export const ELECTRON_BUILDER_BASE = (ed, version, extra = {}) => ({
  appId: ed.appId, productName: ed.name, copyright: "© PAV — Production Audiovisuelle",
  directories: { output: `dist/${ed.id}` }, files: ["main.js", "preload.js", "assets/**", "app/**", "package.json"], asar: true,
  win: { target: [{ target: "portable", arch: ["x64"] }], icon: "assets/icon.ico", signAndEditExecutable: false, executableName: ed.exe },
  portable: { artifactName: `${ed.exe}-\${version}-portable.exe` },
  mac: { target: [{ target: "zip", arch: ["arm64", "x64"] }], icon: "assets/icon.png", category: "public.app-category.business", identity: null, artifactName: `${ed.exe}-\${version}-mac-\${arch}.\${ext}` },
  ...extra,
});
