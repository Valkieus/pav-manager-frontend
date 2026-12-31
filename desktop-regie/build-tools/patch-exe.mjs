// Applique l'icône PAV et les informations de version (propriétés du fichier .exe) sans Wine : édition directe des ressources Windows.
import { readFileSync, writeFileSync } from "node:fs";
import * as ResEdit from "resedit";

export function patchExe(exePath, icoPath, version = "1.0.0", name = "PAV Régie") {
  const exe = ResEdit.NtExecutable.from(readFileSync(exePath));
  const res = ResEdit.NtExecutableResource.from(exe);
  const ico = ResEdit.Data.IconFile.from(readFileSync(icoPath));
  const groups = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
  const g = groups[0] || { id: 1, lang: 1033 };
  ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, g.id, g.lang, ico.icons.map((i) => i.data));
  const vis = ResEdit.Resource.VersionInfo.fromEntries(res.entries);
  const vi = vis[0] || ResEdit.Resource.VersionInfo.createEmpty();
  const lang = { lang: 1036, codepage: 1200 };
  const [maj, min, pat] = version.split(".").map((x) => parseInt(x, 10) || 0);
  vi.setFileVersion(maj, min, pat, 0, 1036); vi.setProductVersion(maj, min, pat, 0, 1036);
  vi.setStringValues(lang, { ProductName: name, FileDescription: `${name} — PAV`, CompanyName: "PAV — Production Audiovisuelle", LegalCopyright: "© PAV — Production Audiovisuelle", OriginalFilename: `${name.replace(/[^A-Za-z]/g, "-")}.exe`, InternalName: name.replace(/[^A-Za-z]/g, "-") });
  vi.outputToResourceEntries(res.entries);
  res.outputResource(exe);
  writeFileSync(exePath, Buffer.from(exe.generate()));
}
