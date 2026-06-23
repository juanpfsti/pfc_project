import { useState } from "react";
import { ArrowLeft, ArrowRight, Building2, Leaf, LockKeyhole, Mail, UserRound } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { TURMAS } from "../data/seedData";
import { useAuth } from "../context/AuthContext";

const initialForm = {
  nome: "",
  email: "",
  senha: "",
  turma: "",
  escola: "",
};

export default function CriarPerfil() {
  const { cadastrar } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErro("");
    setCarregando(true);

    try {
      await cadastrar(form);
      navigate("/", { replace: true });
    } catch (error) {
      setErro(error.message || "Não foi possível criar a conta.");
    } finally {
      setCarregando(false);
    }
  };

  return (
    <main className="marine-app-bg flex min-h-screen items-center justify-center px-5 py-10">
      <section className="w-full max-w-2xl overflow-hidden rounded-3xl border border-white/80 bg-white shadow-sm">
        <div className="bg-gradient-to-r from-sky-500 to-emerald-500 px-5 py-6 text-white sm:px-8">
          <Link to="/login" className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-white/90 hover:text-white">
            <ArrowLeft size={16} aria-hidden="true" />
            Voltar
          </Link>
          <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-sm font-black uppercase tracking-wide">
            <Leaf size={15} aria-hidden="true" />
            Novo guardião
          </p>
          <h1 className="mt-3 text-3xl font-black">Criar conta</h1>
          <p className="mt-2 max-w-xl text-sm font-semibold text-cyan-50">
            O perfil conecta aluno, turma e escola às missões ambientais locais.
          </p>
        </div>

        <form className="grid gap-4 px-5 py-6 sm:grid-cols-2 sm:px-8" onSubmit={handleSubmit}>
          {erro ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 sm:col-span-2">
              {erro}
            </div>
          ) : null}

          <Field className="sm:col-span-2" icon={UserRound} label="Nome">
            <input
              name="nome"
              value={form.nome}
              onChange={handleChange}
              autoComplete="name"
              maxLength={80}
              className="form-input"
              required
            />
          </Field>

          <Field icon={Mail} label="Email">
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              autoComplete="email"
              className="form-input"
              required
            />
          </Field>

          <Field icon={LockKeyhole} label="Senha">
            <input
              name="senha"
              type="password"
              value={form.senha}
              onChange={handleChange}
              autoComplete="new-password"
              minLength={8}
              className="form-input"
              required
            />
          </Field>

          <label className="block">
            <span className="mb-1.5 block text-sm font-bold text-slate-700">Turma</span>
            <select
              name="turma"
              value={form.turma}
              onChange={handleChange}
              className="w-full rounded-2xl border border-slate-300 bg-white px-3 py-3 text-slate-950 outline-none transition focus:border-sky-600 focus:ring-4 focus:ring-sky-100"
            >
              <option value="">Selecione</option>
              {TURMAS.map((turma) => (
                <option key={turma} value={turma}>{turma}</option>
              ))}
            </select>
          </label>

          <Field icon={Building2} label="Escola">
            <input
              name="escola"
              value={form.escola}
              onChange={handleChange}
              maxLength={80}
              className="form-input"
            />
          </Field>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={carregando}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-500 px-4 py-3 font-black text-white transition hover:bg-sky-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {carregando ? "Criando..." : "Criar conta"}
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}

function Field({ icon: Icon, label, children, className = "" }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-bold text-slate-700">{label}</span>
      <span className="relative block">
        <Icon className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        {children}
      </span>
    </label>
  );
}
