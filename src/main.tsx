import { StrictMode, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import App from "./App.tsx";

// Dev-only preview with fake data (never included in production builds).
if (import.meta.env.DEV && new URLSearchParams(location.search).has("preview")) sessionStorage.setItem("preview", "1");
const Preview = import.meta.env.DEV && sessionStorage.getItem("preview")
  ? lazy(() => import("./dev/Preview.tsx"))
  : null;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {Preview ? <Suspense fallback={null}><Preview /></Suspense> : <App />}
  </StrictMode>,
);

// PWA: registra o service worker só em produção (no dev ele atrapalharia o recarregamento).
if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => { navigator.serviceWorker.register("/sw.js").catch(() => {}); });
}
