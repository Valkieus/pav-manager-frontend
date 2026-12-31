// Captures de l'édition « PAV Manager » complète contre le faux serveur.
const { _electron } = require("playwright"); const { execSync } = require("child_process"); const path = require("path"); const fs = require("fs");
const out = process.argv[2] || "/tmp/complet-shots"; fs.mkdirSync(out, { recursive: true });
(async () => {
  const { start } = await import("./mock-server.mjs"); const srv = start(8765);
  const app = await _electron.launch({ executablePath: require(path.join(__dirname, "..", "node_modules", "electron")), args: ["--no-sandbox", path.join(__dirname, "..", "main.js")], env: { ...process.env, NO_PROXY: "127.0.0.1", no_proxy: "127.0.0.1", PAV_BACKEND_URL: "http://127.0.0.1:8765" } });
  const win = await app.firstWindow(); await win.setViewportSize({ width: 1360, height: 860 }); await win.waitForLoadState("domcontentloaded");
  console.log("title:", await win.title());
  await win.evaluate(() => { localStorage.setItem("token", "demo-token"); localStorage.setItem("theme", "dark"); }); await win.reload(); await win.waitForTimeout(3000);
  const go = async (p, name) => { await win.evaluate((x) => { window.history.pushState({}, "", x); window.dispatchEvent(new PopStateEvent("popstate")); }, p); await win.waitForTimeout(1800); await win.screenshot({ path: path.join(out, name + ".png") }); console.log("shot", name, win.url()); };
  await win.screenshot({ path: path.join(out, "01-accueil.png") }); console.log("shot 01", win.url());
  if (process.platform === "darwin") {   // vrai écran du Mac : fenêtre, barre de titre et barre de menus macOS
    try { await win.bringToFront(); await win.waitForTimeout(1500); execSync(`screencapture -x "${path.join(out, "00-ecran-mac.png")}"`); console.log("screencapture ok"); } catch (e) { console.log("screencapture impossible:", String(e.message).slice(0, 120)); }
  }
  await go("/planning", "02-planning"); await go("/effectif", "03-effectif"); await go("/logistique", "04-logistique"); await go("/documents", "05-documents"); await go("/mon-espace", "06-mon-espace");
  await app.close(); srv.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
