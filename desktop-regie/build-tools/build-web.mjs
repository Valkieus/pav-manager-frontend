// Compile l'interface web en mode « Régie » (outils des régisseurs seulement) et la copie dans ./app.
import { execSync } from "node:child_process";
import { cpSync, rmSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { EDITIONS } from "./editions.mjs";
const here = dirname(fileURLToPath(import.meta.url));
const web = join(here, "..", "..");            // dossier de PAV Manager (frontend)
const out = join(here, "..", "app");
const ed = EDITIONS[process.argv[2] || "regie"];
const env = { ...process.env, ...ed.env, REACT_APP_BACKEND_URL: "", REACT_APP_PUBLIC_ORIGIN: "https://pav-manager-app.netlify.app", DISABLE_ESLINT_PLUGIN: "true", CI: "false", GENERATE_SOURCEMAP: "false" };
execSync("npm run build", { cwd: web, env, stdio: "inherit" });
if (existsSync(out)) rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(join(web, "build"), out, { recursive: true });
// Pas de service worker de PAV Manager dans l'application de bureau (le cache hors ligne est géré par l'application).
for (const f of ["service-worker.js", "sw-register.js"]) rmSync(join(out, f), { force: true });
import { readFileSync, writeFileSync } from "node:fs";
const idx = join(out, "index.html");
writeFileSync(idx, readFileSync(idx, "utf8").replace("<title>PAV Manager</title>", `<title>${ed.name}</title>`).replace(/<script[^>]*sw-register\.js[^>]*><\/script>/g, ""));
writeFileSync(join(out, "edition.json"), JSON.stringify({ id: ed.id, name: ed.name, tagline: ed.tagline, home: ed.home, menu: ed.menu }));
console.log("Interface copiée dans", out);
