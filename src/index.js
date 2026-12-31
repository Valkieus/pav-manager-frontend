import React from "react";
import ReactDOM from "react-dom/client";
import "@/index.css";
import App from "@/App";
import ErrorBoundary from "@/components/ErrorBoundary";
import "@/utils/pwaInstall"; // enregistre le listener beforeinstallprompt le plus tot possible
import { isChunkError, reloadForNewVersion } from "@/lib/lazyWithRetry";
import { installOfflineCache, installDesktopBridge } from "@/regie/offline";
import RegieStatus from "@/regie/RegieStatus";
import { startAutoSync } from "@/regie/sync";

const REGIE = process.env.REACT_APP_REGIE === "1";
const DESKTOP = REGIE || process.env.REACT_APP_DESKTOP === "1";   // application de bureau : édition « Régie » ou « PAV Manager complet »
if (DESKTOP) { installOfflineCache(); installDesktopBridge(); }
if (REGIE) startAutoSync();

// Nouvelle version déployée pendant qu'un onglet est ouvert : un chunk JS
// introuvable déclenche un rechargement unique au lieu d'un écran d'erreur.
window.addEventListener("unhandledrejection", (e) => {
  if (isChunkError(e.reason)) reloadForNewVersion();
});

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
      {DESKTOP && <RegieStatus />}
    </ErrorBoundary>
  </React.StrictMode>,
);

// Pages préchargées en arrière-plan une fois l'application affichée (voir lib/lazyWithRetry.js).
import { prefetchLazyRoutes } from './lib/lazyWithRetry';
window.addEventListener('load', () => setTimeout(prefetchLazyRoutes, 1500));
