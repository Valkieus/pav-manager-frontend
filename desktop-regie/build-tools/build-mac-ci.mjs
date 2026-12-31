// Fabrication macOS exécutée sur un Mac (GitHub Actions) : .app signée « ad hoc » (gratuit) + .dmg + .zip, Apple Silicon et Intel.
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { EDITIONS, ELECTRON_BUILDER_BASE } from "./editions.mjs";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const ed = EDITIONS[process.argv[2] || "complet"];
const version = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version;
const base = ELECTRON_BUILDER_BASE(ed, version);
const cfg = { ...base, mac: { ...base.mac, identity: "-", target: [{ target: "dmg", arch: ["arm64", "x64"] }, { target: "zip", arch: ["arm64", "x64"] }], hardenedRuntime: false, gatekeeperAssess: false },
  dmg: { artifactName: `${ed.exe}-\${version}-mac-\${arch}.\${ext}`, title: `${ed.name}` } };
const f = join(root, "build-tools", `.builder-mac-${ed.id}.json`); writeFileSync(f, JSON.stringify(cfg, null, 2));
execSync(`npx electron-builder --config ${f} --mac --publish never`, { cwd: root, stdio: "inherit" });
