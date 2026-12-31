// PAV Régie — application de bureau (Windows / Linux / macOS).
// L'interface est celle de PAV Manager réduite aux outils des régisseurs, servie localement (protocole sécurisé « pavregie://app »).
// Les appels /api sont relayés par ce processus vers le serveur PAV : aucun souci de CORS, aucune adresse de serveur exposée à la page.
const { app, BrowserWindow, Menu, protocol, net, shell, dialog, ipcMain, session, nativeImage, screen } = require("electron");
const path = require("path");
const fs = require("fs");
const { pathToFileURL } = require("url");

const BACKEND = process.env.PAV_BACKEND_URL || "https://pav-backend-eu.onrender.com";
const WEB_ORIGIN = "https://pav-manager-app.netlify.app";
const SCHEME = "pavregie";
const ROOT = path.join(__dirname, "app");
// Édition (« PAV Régie » ou « PAV Manager » complet), écrite par le script de fabrication à côté de l'interface.
const EDITION = (() => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, "edition.json"), "utf8")); } catch { return { id: "regie", name: "PAV Régie", tagline: "Application des régisseurs", menu: [["Logistique (régisseurs)", "/logistique"], ["Parc matériel (QR codes)", "/parc-materiel"], ["Exports et rapports", "/exports"], ["Mon espace", "/mon-espace"]] }; } })();

protocol.registerSchemesAsPrivileged([{ scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }]);

if (!app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }

let win = null;
const stateFile = () => path.join(app.getPath("userData"), "window-state.json");
const loadState = () => { try { return JSON.parse(fs.readFileSync(stateFile(), "utf8")); } catch { return {}; } };
const saveState = () => { try { if (win && !win.isDestroyed() && !win.isMinimized()) fs.writeFileSync(stateFile(), JSON.stringify({ ...win.getNormalBounds(), max: win.isMaximized(), zoom: win.webContents.getZoomFactor() })); } catch { /* sans importance */ } };

const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf", ".map": "application/json", ".webmanifest": "application/manifest+json", ".wasm": "application/wasm" };

async function handle(request) {
  const url = new URL(request.url);
  // 1) /api/* : relais vers le serveur PAV (même origine pour la page).
  if (url.pathname.startsWith("/api/")) {
    const headers = new Headers(request.headers);
    ["origin", "referer", "host", "cookie"].forEach((h) => headers.delete(h));
    headers.set("user-agent", `PAV-Regie/${app.getVersion()} (${process.platform})`);
    const init = { method: request.method, headers, bypassCustomProtocolHandlers: true, redirect: "manual" };
    if (!["GET", "HEAD"].includes(request.method)) { init.body = request.body; init.duplex = "half"; }
    try { return await net.fetch(BACKEND + url.pathname + url.search, init); }
    catch (e) { return Response.error(); }   // vraie erreur réseau côté page : le mode hors ligne (copie locale) prend le relais
  }
  // 2) Fichiers de l'application, avec repli sur index.html (routes React).
  let rel = decodeURIComponent(url.pathname);
  if (rel === "/" || rel === "") rel = "/index.html";
  let file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT)) return new Response("Interdit", { status: 403 });
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(ROOT, "index.html");
  const res = await net.fetch(pathToFileURL(file).toString(), { bypassCustomProtocolHandlers: true });
  const headers = new Headers(res.headers);
  headers.set("content-type", MIME[path.extname(file).toLowerCase()] || "application/octet-stream");
  if (file.endsWith("index.html")) headers.set("cache-control", "no-cache");
  return new Response(res.body, { status: res.status, headers });
}

const CSP = [
  "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob: https:", "media-src 'self' blob:", "frame-src 'self' blob:",
  "font-src 'self' data:", "connect-src 'self' blob:", "worker-src 'self' blob:", "object-src 'self' blob:", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
].join("; ");

// Dimensionnement : la fenêtre s'adapte toujours à l'écran (jamais plus grande que la zone utile, jamais hors écran) ;
// sur un petit écran (portable 1366×768, Mac 13") elle s'ouvre agrandie, avec un zoom adapté ; taille, position et zoom sont mémorisés.
function createWindow() {
  const st = loadState();
  const primary = screen.getPrimaryDisplay().workArea;
  let width = Math.min(st.width || 1360, primary.width), height = Math.min(st.height || 860, primary.height);
  let x = st.x, y = st.y;
  const onScreen = Number.isFinite(x) && Number.isFinite(y) && screen.getAllDisplays().some((d) => { const a = d.workArea; return x + 80 < a.x + a.width && x + width - 80 > a.x && y + 40 < a.y + a.height && y > a.y - 20; });
  if (!onScreen) { x = primary.x + Math.round((primary.width - width) / 2); y = primary.y + Math.round((primary.height - height) / 2); }
  const small = primary.width < 1400 || primary.height < 800;
  win = new BrowserWindow({
    width, height, x, y, minWidth: Math.min(900, primary.width), minHeight: Math.min(600, primary.height), show: false, backgroundColor: "#0b0d12",
    title: EDITION.name, icon: path.join(__dirname, "assets", "icon.png"), autoHideMenuBar: false,
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false },
  });
  if (st.max || (small && st.max !== false && !st.width)) win.maximize();
  win.webContents.on("did-finish-load", () => { win.webContents.setZoomFactor(st.zoom || (primary.width < 1300 ? 0.9 : 1)); });
  win.on("resize", () => { const [w] = win.getContentSize(); if (w < 1100 && !st.zoom && win.webContents.getZoomFactor() > 0.9) win.webContents.setZoomFactor(0.9); });
  win.once("ready-to-show", () => win.show());
  win.on("close", saveState);
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/i.test(url)) shell.openExternal(url); return { action: "deny" }; });
  win.webContents.on("will-navigate", (e, url) => { if (!url.startsWith(`${SCHEME}://app`)) { e.preventDefault(); if (/^https?:/i.test(url)) shell.openExternal(url); } });
  win.loadURL(`${SCHEME}://app/`);
}

const go = (p) => win && win.webContents.send("regie:navigate", p);
function buildMenu() {
  const isMac = process.platform === "darwin";
  const tpl = [
    ...(isMac ? [{ role: "appMenu" }] : []),
    { label: "Fichier", submenu: [
      { label: "Actualiser les données", accelerator: "F5", click: () => win && win.webContents.reload() },
      { label: "Exporter la base locale (JSON)…", accelerator: "CmdOrCtrl+E", click: () => win && win.webContents.send("regie:export-cache") },
      { label: "Imprimer…", accelerator: "CmdOrCtrl+P", click: () => win && win.webContents.print() },
      { type: "separator" }, isMac ? { role: "close", label: "Fermer" } : { role: "quit", label: "Quitter" } ] },
    { label: "Aller à", submenu: EDITION.menu.map(([label, to], i) => ({ label, accelerator: `CmdOrCtrl+${i + 1}`, click: () => go(to) })) },
    { label: "Affichage", submenu: [
      { role: "resetZoom", label: "Taille normale" }, { role: "zoomIn", label: "Agrandir" }, { role: "zoomOut", label: "Réduire" },
      { type: "separator" }, { role: "togglefullscreen", label: "Plein écran" } ] },
    { label: "Aide", submenu: [
      { label: "Ouvrir PAV Manager dans le navigateur", click: () => shell.openExternal(WEB_ORIGIN) },
      { label: "Dossier des données de l'application", click: () => shell.openPath(app.getPath("userData")) },
      { type: "separator" },
      { label: `À propos de ${EDITION.name}`, click: () => dialog.showMessageBox(win, { type: "info", title: EDITION.name, message: `${EDITION.name} ${app.getVersion()}`, detail: `${EDITION.tagline} — PAV, Production Audiovisuelle.\nMode hors ligne en lecture (dernières données connues).\n\nLes données sont celles de PAV Manager (serveur PAV).`, icon: nativeImage.createFromPath(path.join(__dirname, "assets", "icon.png")) }) } ] },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(tpl));
}

app.whenReady().then(() => {
  protocol.handle(SCHEME, handle);
  const ses = session.defaultSession;
  // Caméra (scan des QR codes) : autorisée uniquement pour l'application elle-même.
  ses.setPermissionRequestHandler((wc, perm, cb, details) => cb(perm === "media" && String(details.requestingUrl || "").startsWith(`${SCHEME}://app`)));
  ses.setPermissionCheckHandler((wc, perm, origin) => perm === "media" && String(origin || "").startsWith(`${SCHEME}://app`));
  ses.webRequest.onHeadersReceived((d, cb) => {
    const h = { ...d.responseHeaders };
    if (d.url.startsWith(`${SCHEME}://app`) && d.resourceType === "mainFrame") h["Content-Security-Policy"] = [CSP];
    cb({ responseHeaders: h });
  });
  ipcMain.handle("regie:version", () => app.getVersion());
  ipcMain.handle("regie:open-external", (_e, url) => { if (/^https:\/\//i.test(url)) shell.openExternal(url); });
  ipcMain.handle("regie:save-file", async (_e, name, text) => {
    const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath("documents"), String(name).replace(/[\\/:*?"<>|]/g, "_")), filters: [{ name: "JSON", extensions: ["json"] }, { name: "Tous les fichiers", extensions: ["*"] }] });
    if (r.canceled || !r.filePath) return { ok: false };
    fs.writeFileSync(r.filePath, text, "utf8"); return { ok: true, path: r.filePath };
  });
  ipcMain.handle("regie:save-pdf", async (_e, name) => {
    const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath("documents"), String(name).replace(/[\\/:*?"<>|]/g, "_")), filters: [{ name: "PDF", extensions: ["pdf"] }] });
    if (r.canceled || !r.filePath) return { ok: false };
    const pdf = await win.webContents.printToPDF({ printBackground: true, pageSize: "A4", margins: { marginType: "default" } });
    fs.writeFileSync(r.filePath, pdf); return { ok: true, path: r.filePath };
  });
  buildMenu(); createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("second-instance", () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
