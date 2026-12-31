// Compile l'interface web en mode « Régie » (outils des régisseurs seulement) et la copie dans ./app.
import { execSync } from "node:child_process";
import { cpSync, rmSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const web = join(here, "..", "..");            // dossier de PAV Manager (frontend)
const out = join(here, "..", "app");
const env = { ...process.env, REACT_APP_REGIE: "1", REACT_APP_BACKEND_URL: "", REACT_APP_PUBLIC_ORIGIN: "https://pav-manager-app.netlify.app", DISABLE_ESLINT_PLUGIN: "true", CI: "false", GENERATE_SOURCEMAP: "false" };
execSync("npm run build", { cwd: web, env, stdio: "inherit" });
if (existsSync(out)) rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(join(web, "build"), out, { recursive: true });
// Pas de service worker de PAV Manager dans l'application de bureau (le cache hors ligne est géré par l'application).
for (const f of ["service-worker.js", "sw-register.js"]) rmSync(join(out, f), { force: true });
import { readFileSync, writeFileSync } from "node:fs";
const idx = join(out, "index.html");
writeFileSync(idx, readFileSync(idx, "utf8").replace("<title>PAV Manager</title>", "<title>PAV Régie</title>").replace(/<script[^>]*sw-register\.js[^>]*><\/script>/g, ""));
console.log("Interface copiée dans", out);
