import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import AppLayout from "./layouts/AppLayout";
import Aprender from "./pages/Aprender";
import Conquistas from "./pages/Conquistas";
import Conta from "./pages/Conta";
import CriarPerfil from "./pages/CriarPerfil";
import Dashboard from "./pages/Dashboard";
import GestaoConteudo from "./pages/GestaoConteudo";
import Jogos from "./pages/Jogos";
import MeuProgresso from "./pages/MeuProgresso";
import MissoesDiarias from "./pages/MissoesDiarias";
import ModuloAprender from "./pages/ModuloAprender";
import TelaBoasVindas from "./pages/TelaBoasVindas";

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 text-blue-700">
      <Loader2 className="animate-spin" size={28} aria-hidden="true" />
    </div>
  );
}

function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;

  return <Outlet />;
}

function PublicOnlyRoute() {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;
  if (user) return <Navigate to="/" replace />;

  return <Outlet />;
}

function AdminRoute() {
  const { user, loading } = useAuth();

  if (loading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  if (!user.admin) return <Navigate to="/" replace />;

  return <Outlet />;
}

function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<TelaBoasVindas />} />
        <Route path="/cadastro" element={<CriarPerfil />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="/missoes" element={<MissoesDiarias />} />
          <Route path="/aprender" element={<Aprender />} />
          <Route path="/aprender/:moduloId" element={<ModuloAprender />} />
          <Route path="/conquistas" element={<Conquistas />} />
          <Route path="/progresso" element={<MeuProgresso />} />
          <Route path="/conta" element={<Conta />} />
          <Route path="/jogos" element={<Jogos />} />
        </Route>
      </Route>

      <Route element={<AdminRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/gestao" element={<GestaoConteudo />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
