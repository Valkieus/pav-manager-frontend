// Lance l'application (Electron) contre le faux serveur, parcourt les écrans et enregistre des captures (maquettes).
const { _electron } = require("playwright"); const path = require("path"); const fs = require("fs");
const out = process.argv[2] || "/tmp/regie-shots"; fs.mkdirSync(out, { recursive: true });
(async () => {
  const { start } = await import("./mock-server.mjs"); const srv = start(8765);
  const app = await _electron.launch({ executablePath: require(path.join(__dirname, "..", "node_modules", "electron")), args: ["--no-sandbox", path.join(__dirname, "..", "main.js")], env: { ...process.env, NO_PROXY: "127.0.0.1,localhost", no_proxy: "127.0.0.1,localhost", PAV_BACKEND_URL: "http://127.0.0.1:8765" } });
  const win = await app.firstWindow(); await win.setViewportSize({ width: 1360, height: 860 });
  await win.waitForLoadState("domcontentloaded");
  await win.evaluate(() => { localStorage.setItem("token", "demo-token"); localStorage.setItem("theme", "dark"); }); await win.reload(); await win.waitForTimeout(2500);
  const shot = async (name) => { await win.waitForTimeout(900); await win.screenshot({ path: path.join(out, name + ".png") }); console.log("shot", name, win.url()); };
  await shot("01-logistique");
  for (const [label, name] of [["Entrées / Sorties", "02-entrees-sorties"], ["Stock", "03-stock"], ["Incidents", "04-incidents"], ["Contacts", "05-contacts"]]) {
    const b = win.getByRole("button", { name: new RegExp(label, "i") }).first(); if (await b.count()) { await b.click().catch(() => {}); await shot(name); }
  }
  await win.evaluate(() => { window.history.pushState({}, "", "/parc-materiel"); window.dispatchEvent(new PopStateEvent("popstate")); }); await shot("06-parc-scan");
  const lab = win.getByRole("tab", { name: /Étiquettes/ }); if (await lab.count()) { await lab.click(); await shot("07-etiquettes"); }
  const suivi = win.getByRole("tab", { name: /Suivi/ }); if (await suivi.count()) { await suivi.click(); await shot("08-suivi"); }
  await win.evaluate(() => { window.history.pushState({}, "", "/exports"); window.dispatchEvent(new PopStateEvent("popstate")); }); await win.waitForTimeout(1500); await shot("09-exports");
  // mode hors ligne : on coupe le faux serveur puis on recharge les données
  srv.close(); srv.closeAllConnections?.(); await win.evaluate(() => { window.history.pushState({}, "", "/logistique"); window.dispatchEvent(new PopStateEvent("popstate")); }); await win.reload(); await win.waitForTimeout(3500); await shot("10-hors-ligne");
  await app.close(); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
