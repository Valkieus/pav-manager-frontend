// Fabrique les exécutables Windows : portable (un seul .exe). Fonctionne depuis Linux, macOS ou Windows (sans Wine).
//   1) interface web en mode Régie  2) application Windows « dir »  3) icône + infos de version  4) portable + installateur
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { patchExe } from "./patch-exe.mjs";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const run = (c) => execSync(c, { cwd: root, stdio: "inherit" });
const version = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version;
if (!process.argv.includes("--skip-web")) run("node build-tools/build-web.mjs");
run("npx electron-builder --win dir --x64 --publish never");
patchExe(join(root, "dist", "win-unpacked", "PAV-Regie.exe"), join(root, "assets", "icon.ico"), version);
run("npx electron-builder --prepackaged dist/win-unpacked --win portable --x64 --publish never");
console.log("Terminé : voir le dossier dist/");
