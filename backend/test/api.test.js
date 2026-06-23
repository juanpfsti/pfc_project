import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { createEcoMarServer } from "../src/httpApp.js";

let server;
let baseUrl;
let tempDir;

beforeEach(async () => {
  tempDir = mkdtempSync(join(tmpdir(), "ecomar-test-"));
  server = createEcoMarServer({ dbPath: join(tempDir, "test.sqlite") });
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api`;
});

afterEach(async () => {
  await new Promise((resolve) => server.close(resolve));
  server.service.close();
  rmSync(tempDir, { recursive: true, force: true });
});

describe("auth", () => {
  it("cadastra, autentica, retorna sessao e faz logout", async () => {
    const registered = await api("/auth/register", {
      method: "POST",
      body: {
        nome: "Ana Costa",
        email: "ana@example.com",
        senha: "segredo123",
        turma: "6 Ano",
        escola: "Escola Azul",
      },
    });

    assert.equal(registered.usuario.email, "ana@example.com");
    assert.equal(registered.usuario.tipoUsuario, "admin");
    assert.ok(registered.token);

    const me = await api("/auth/me", { token: registered.token });
    assert.equal(me.usuario.nome, "Ana Costa");

    await api("/auth/logout", { method: "POST", token: registered.token });
    await assert.rejects(() => api("/auth/me", { token: registered.token }), /Sessao expirada/);

    const logged = await api("/auth/login", {
      method: "POST",
      body: { email: "ana@example.com", senha: "segredo123" },
    });
    assert.equal(logged.usuario.email, "ana@example.com");
  });

  it("restringe gestao de conteudo para administradores", async () => {
    const admin = await createUser("admin@example.com");
    const student = await createUser("aluno@example.com");

    assert.equal(admin.usuario.admin, true);
    assert.equal(student.usuario.admin, false);

    await assert.rejects(() => api("/admin/content", { token: student.token }), /Apenas administradores/);

    const mission = await api("/admin/missions", {
      method: "POST",
      token: admin.token,
      body: {
        titulo: "Auditoria de residuos",
        descricao: "Registrar itens encontrados no caminho ate a escola.",
        aprendizado: "Observacao ambiental",
        impacto: "Melhora a consciencia sobre descarte.",
        categoria: "Observacao",
        xpRecompensa: 45,
        validationType: "list",
        active: true,
      },
    });

    assert.equal(mission.missao.id, "auditoria-de-residuos");
    const content = await api("/admin/content", { token: admin.token });
    assert.ok(content.missoes.some((item) => item.id === "auditoria-de-residuos"));
  });
});

describe("atividades e progresso", () => {
  it("rejeita missao sem evidencia e concede XP uma vez quando valida", async () => {
    const { token } = await createUser();

    await assert.rejects(() => api("/missions/lixo-marinho/submit", {
      method: "POST",
      token,
      body: { residuo1: "garrafa" },
    }), /tres residuos/);

    const done = await api("/missions/lixo-marinho/submit", {
      method: "POST",
      token,
      body: { residuo1: "garrafa", residuo2: "sacola", residuo3: "canudo" },
    });

    assert.equal(done.usuario.missoesConcluidas, 1);
    assert.equal(done.xpGanho, 100);
    assert.equal(done.novasConquistas[0].id, "primeira-missao");

    const repeated = await api("/missions/lixo-marinho/submit", {
      method: "POST",
      token,
      body: { residuo1: "garrafa", residuo2: "sacola", residuo3: "canudo" },
    });

    assert.equal(repeated.xpGanho, 0);
    assert.equal(repeated.usuario.xp, done.usuario.xp);
  });

  it("valida quiz no backend e rejeita resposta incorreta", async () => {
    const { token } = await createUser("quiz@example.com");

    await assert.rejects(() => api("/missions/quiz-ambiental/submit", {
      method: "POST",
      token,
      body: {
        respostas: {
          "residuo-praia": "ignorar",
          "animal-silvestre": "observar-distancia",
          microplasticos: "reutilizaveis",
        },
      },
    }), /Revise o quiz/);

    const result = await api("/missions/quiz-ambiental/submit", {
      method: "POST",
      token,
      body: {
        respostas: {
          "residuo-praia": "recolher-descartar",
          "animal-silvestre": "observar-distancia",
          microplasticos: "reutilizaveis",
        },
      },
    });

    assert.equal(result.usuario.missoesConcluidas, 1);
  });

  it("concede aula uma unica vez", async () => {
    const { token } = await createUser("aula@example.com");
    const payload = { resposta: "Vou observar a praia sem interferir na vida marinha local." };

    const first = await api("/learning/modules/vida-marinha/lessons/ecossistemas-costeiros/submit", {
      method: "POST",
      token,
      body: payload,
    });
    const second = await api("/learning/modules/vida-marinha/lessons/ecossistemas-costeiros/submit", {
      method: "POST",
      token,
      body: payload,
    });

    assert.equal(first.usuario.aulasConcluidas, 1);
    assert.equal(second.xpGanho, 0);
    assert.equal(second.usuario.xp, first.usuario.xp);
  });
});

describe("jogos", () => {
  it("controla pares do jogo da memoria e premia ao completar", async () => {
    const { token, usuario } = await createUser("memoria@example.com");
    const started = await api("/games/memory/sessions", { method: "POST", token });
    const row = server.service.db.prepare("SELECT state_json FROM game_sessions WHERE id = ?")
      .get(started.sessionId);
    const state = JSON.parse(row.state_json);
    const bySymbol = new Map();

    state.cards.forEach((card) => {
      bySymbol.set(card.symbol, [...(bySymbol.get(card.symbol) || []), card.id]);
    });

    let latest;
    for (const pair of bySymbol.values()) {
      latest = await api(`/games/memory/sessions/${started.sessionId}/flip`, {
        method: "POST",
        token,
        body: { cardId: pair[0] },
      });
      latest = await api(`/games/memory/sessions/${started.sessionId}/flip`, {
        method: "POST",
        token,
        body: { cardId: pair[1] },
      });
    }

    assert.equal(latest.jogo.completed, true);
    assert.equal(latest.xpGanho, 70);
    assert.equal(latest.usuario.xp, usuario.xp + 70);

    const repeated = await api(`/games/memory/sessions/${started.sessionId}/flip`, {
      method: "POST",
      token,
      body: { cardId: state.cards[0].id },
    });
    assert.equal(repeated.xpGanho, 0);
  });

  it("rejeita movimento ilegal no puzzle e premia solucao", async () => {
    const { token } = await createUser("puzzle@example.com");
    const started = await api("/games/puzzle/sessions", { method: "POST", token });

    server.service.db.prepare(`
      UPDATE game_sessions
      SET state_json = ?
      WHERE id = ?
    `).run(JSON.stringify({
      board: [1, 2, 3, 4, 5, 6, 0, 7, 8],
      moves: 0,
      completed: false,
      xpReward: 90,
    }), started.sessionId);

    await assert.rejects(() => api(`/games/puzzle/sessions/${started.sessionId}/move`, {
      method: "POST",
      token,
      body: { tile: 5 },
    }), /Movimento invalido/);

    await api(`/games/puzzle/sessions/${started.sessionId}/move`, {
      method: "POST",
      token,
      body: { tile: 7 },
    });
    const solved = await api(`/games/puzzle/sessions/${started.sessionId}/move`, {
      method: "POST",
      token,
      body: { tile: 8 },
    });

    assert.equal(solved.jogo.completed, true);
    assert.equal(solved.xpGanho, 90);
  });
});

async function createUser(email = "eco@example.com") {
  return api("/auth/register", {
    method: "POST",
    body: {
      nome: "Usuario Eco",
      email,
      senha: "segredo123",
      turma: "7 Ano",
      escola: "Escola do Mar",
    },
  });
}

async function api(path, { method = "GET", body, token } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.erro || `HTTP ${response.status}`);
  }

  return payload;
}
