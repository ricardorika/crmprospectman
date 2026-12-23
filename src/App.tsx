import { useCallback, useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import type { Session } from "@supabase/supabase-js";
import { db, isConfigured } from "./data/supabase";
import { ensureDefaults } from "./data/api";
import { DataProvider } from "./data/DataProvider";
import { ToastProvider, useToast } from "./components/Toast";
import { ConfigMissing } from "./components/ConfigMissing";
import { Layout } from "./components/Layout";
import { Login } from "./pages/Login";
import { Dashboard } from "./pages/Dashboard";
import { Leads } from "./pages/Leads";
import { Retornos } from "./pages/Retornos";
import { Mensagens } from "./pages/Mensagens";
import { Importar } from "./pages/Importar";
import { Configuracoes } from "./pages/Configuracoes";

function Authed({ session }: { session: Session }) {
  const toast = useToast();
  const [ready, setReady] = useState(false);
  const onError = useCallback((m: string) => toast(m, "err"), [toast]);
  useEffect(() => {
    ensureDefaults().catch((e) => toast((e as Error).message, "err")).finally(() => setReady(true));
  }, [session.user.id, toast]);
  if (!ready) return <div className="loading">Preparando sua conta…</div>;
  return (
    <DataProvider onError={onError}>
      <Routes>
        <Route element={<Layout email={session.user.email ?? ""} />}>
          <Route index element={<Dashboard />} />
          <Route path="leads" element={<Leads />} />
          <Route path="retornos" element={<Retornos />} />
          <Route path="mensagens" element={<Mensagens />} />
          <Route path="importar" element={<Importar />} />
          <Route path="configuracoes" element={<Configuracoes />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </DataProvider>
  );
}

function Root() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  useEffect(() => {
    const auth = db().auth;
    auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  if (session === undefined) return <div className="loading">Carregando…</div>;
  return session ? <Authed key={session.user.id} session={session} /> : <Login />;
}

export default function App() {
  if (!isConfigured) return <ConfigMissing />;
  return (
    <ToastProvider>
      <BrowserRouter><Root /></BrowserRouter>
    </ToastProvider>
  );
}
