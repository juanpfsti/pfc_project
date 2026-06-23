import { useState } from "react";
import { KeyRound, LogOut, Save, UserRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import PageShell from "../components/PageShell";
import { TURMAS } from "../data/seedData";
import { conta } from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function Conta() {
  const { user, atualizarUsuario, logout } = useAuth();
  const navigate = useNavigate();
  const [perfil, setPerfil] = useState({
    nome: user?.nome || "",
    turma: user?.turma || "",
    escola: user?.escola || "",
  });
  const [senhas, setSenhas] = useState({
    senhaAtual: "",
    novaSenha: "",
  });
  const [mensagem, setMensagem] = useState("");
  const [erro, setErro] = useState("");
  const [salvandoPerfil, setSalvandoPerfil] = useState(false);
  const [salvandoSenha, setSalvandoSenha] = useState(false);

  const handlePerfilChange = (event) => {
    const { name, value } = event.target;
    setPerfil((current) => ({ ...current, [name]: value }));
  };

  const handleSenhaChange = (event) => {
    const { name, value } = event.target;
    setSenhas((current) => ({ ...current, [name]: value }));
  };

  const salvarPerfil = async (event) => {
    event.preventDefault();
    setMensagem("");
    setErro("");
    setSalvandoPerfil(true);

    try {
      const { usuario } = await conta.atualizar(perfil);
      atualizarUsuario(usuario);
      setMensagem("Perfil atualizado.");
    } catch (error) {
      setErro(error.message || "Não foi possível atualizar o perfil.");
    } finally {
      setSalvandoPerfil(false);
    }
  };

  const alterarSenha = async (event) => {
    event.preventDefault();
    setMensagem("");
    setErro("");
    setSalvandoSenha(true);

    try {
      await conta.alterarSenha(senhas);
      setSenhas({ senhaAtual: "", novaSenha: "" });
      setMensagem("Senha atualizada.");
    } catch (error) {
      setErro(error.message || "Não foi possível alterar a senha.");
    } finally {
      setSalvandoSenha(false);
    }
  };

  const sair = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <PageShell
      title="Conta"
      description="Gerencie seus dados locais de acesso e perfil."
      actions={(
        <button
          type="button"
          onClick={sair}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-100"
        >
          <LogOut size={16} aria-hidden="true" />
          Sair
        </button>
      )}
    >
      {mensagem ? (
        <div className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800">
          {mensagem}
        </div>
      ) : null}
      {erro ? (
        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
          {erro}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={salvarPerfil} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
              <UserRound size={20} aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-black text-slate-950">Perfil</h2>
              <p className="text-sm text-slate-600">{user?.email}</p>
            </div>
          </div>

          <div className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-bold text-slate-700">Nome</span>
              <input
                name="nome"
                value={perfil.nome}
                onChange={handlePerfilChange}
                maxLength={80}
                className="w-full rounded-lg border border-slate-300 px-3 py-3 outline-none transition focus:border-blue-700 focus:ring-4 focus:ring-blue-100"
                required
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-bold text-slate-700">Turma</span>
              <select
                name="turma"
                value={perfil.turma}
                onChange={handlePerfilChange}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-3 outline-none transition focus:border-blue-700 focus:ring-4 focus:ring-blue-100"
              >
                <option value="">Selecione</option>
                {TURMAS.map((turma) => (
                  <option key={turma} value={turma}>{turma}</option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-bold text-slate-700">Escola</span>
              <input
                name="escola"
                value={perfil.escola}
                onChange={handlePerfilChange}
                maxLength={80}
                className="w-full rounded-lg border border-slate-300 px-3 py-3 outline-none transition focus:border-blue-700 focus:ring-4 focus:ring-blue-100"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={salvandoPerfil}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-3 font-bold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Save size={18} aria-hidden="true" />
            {salvandoPerfil ? "Salvando..." : "Salvar perfil"}
          </button>
        </form>

        <form onSubmit={alterarSenha} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <KeyRound size={20} aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-black text-slate-950">Senha</h2>
              <p className="text-sm text-slate-600">Use pelo menos 8 caracteres.</p>
            </div>
          </div>

          <div className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-bold text-slate-700">Senha atual</span>
              <input
                name="senhaAtual"
                type="password"
                value={senhas.senhaAtual}
                onChange={handleSenhaChange}
                autoComplete="current-password"
                className="w-full rounded-lg border border-slate-300 px-3 py-3 outline-none transition focus:border-blue-700 focus:ring-4 focus:ring-blue-100"
                required
              />
            </label>

            <label className="block">
              <span className="mb-1.5 block text-sm font-bold text-slate-700">Nova senha</span>
              <input
                name="novaSenha"
                type="password"
                value={senhas.novaSenha}
                onChange={handleSenhaChange}
                autoComplete="new-password"
                minLength={8}
                className="w-full rounded-lg border border-slate-300 px-3 py-3 outline-none transition focus:border-blue-700 focus:ring-4 focus:ring-blue-100"
                required
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={salvandoSenha}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-3 font-bold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <KeyRound size={18} aria-hidden="true" />
            {salvandoSenha ? "Alterando..." : "Alterar senha"}
          </button>
        </form>
      </div>
    </PageShell>
  );
}
