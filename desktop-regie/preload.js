// Pont sécurisé entre l'application web (renderer, isolé) et le bureau : seulement quelques fonctions, aucune API Node exposée.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("regie", {
  isDesktop: true,
  version: () => ipcRenderer.invoke("regie:version"),
  savePdf: (suggestedName) => ipcRenderer.invoke("regie:save-pdf", String(suggestedName || "rapport.pdf")),
  saveFile: (suggestedName, text) => ipcRenderer.invoke("regie:save-file", String(suggestedName || "export.json"), String(text || "")),
  onNavigate: (cb) => ipcRenderer.on("regie:navigate", (_e, path) => cb(String(path))),
  onExportCache: (cb) => ipcRenderer.on("regie:export-cache", () => cb()),
  openExternal: (url) => ipcRenderer.invoke("regie:open-external", String(url)),
});
