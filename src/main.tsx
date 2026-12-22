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
