// Fabrique l'exécutable Windows (portable, un seul .exe) d'une édition : node build-tools/build-win.mjs regie|complet [--skip-web]
//   1) interface web  2) application Windows « dir »  3) icône + infos de version (sans Wine)  4) .exe portable
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { patchExe } from "./patch-exe.mjs";
import { EDITIONS, ELECTRON_BUILDER_BASE } from "./editions.mjs";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ed = EDITIONS[process.argv[2] || "regie"]; if (!ed) throw new Error("édition inconnue");
const run = (c) => execSync(c, { cwd: root, stdio: "inherit" });
const version = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version;
const cfg = join(root, "build-tools", `.builder-${ed.id}.json`); writeFileSync(cfg, JSON.stringify(ELECTRON_BUILDER_BASE(ed, version), null, 2));
if (!process.argv.includes("--skip-web")) run(`node build-tools/build-web.mjs ${ed.id}`);
run(`npx electron-builder --config ${cfg} --win dir --x64 --publish never`);
patchExe(join(root, "dist", ed.id, "win-unpacked", `${ed.exe}.exe`), join(root, "assets", "icon.ico"), version, ed.name);
run(`npx electron-builder --config ${cfg} --prepackaged dist/${ed.id}/win-unpacked --win portable --x64 --publish never`);
console.log(`Terminé : dist/${ed.id}/`);
