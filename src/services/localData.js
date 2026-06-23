import { achievementsSeed, dailyMissionsSeed, learningModulesSeed } from "../data/seedData";
import { generateId } from "./security";
import { findAccountById, getSessionAccountId, updateAccount } from "./localStore";

const XP_PER_LEVEL = 500;

export function todayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export function publicUser(account) {
  if (!account) return null;

  return {
    id: account.id,
    nome: account.nome,
    email: account.email,
    turma: account.turma,
    escola: account.escola,
    ...normalizeStats(account.stats),
  };
}

export function createAccountState() {
  return {
    stats: normalizeStats(),
    missionsByDate: {},
    learning: {},
    activities: [],
  };
}

export function getCurrentAccount() {
  const accountId = getSessionAccountId();
  if (!accountId) return null;
  return findAccountById(accountId);
}

export function requireCurrentAccount() {
  const account = getCurrentAccount();
  if (!account) {
    throw new Error("Sessão expirada. Entre novamente.");
  }
  return account;
}

export function runWithCurrentAccount(updater) {
  const account = requireCurrentAccount();
  return updateAccount(account.id, updater);
}

export function normalizeStats(stats = {}) {
  const xp = Number.isFinite(stats.xp) ? Math.max(0, stats.xp) : 0;
  const nivel = Math.floor(xp / XP_PER_LEVEL) + 1;
  const xpProximoNivel = nivel * XP_PER_LEVEL;
  const percentualNivel = Math.min(100, Math.round((xp / xpProximoNivel) * 100));

  return {
    xp,
    nivel,
    xpProximoNivel,
    percentualNivel,
    missoesConcluidas: Number.isFinite(stats.missoesConcluidas) ? stats.missoesConcluidas : 0,
    aulasConcluidas: Number.isFinite(stats.aulasConcluidas) ? stats.aulasConcluidas : 0,
    sequenciaDias: Number.isFinite(stats.sequenciaDias) ? stats.sequenciaDias : 0,
    lastActiveDate: stats.lastActiveDate || null,
  };
}

export function withProgress(account) {
  return {
    ...account,
    stats: normalizeStats(account.stats),
    missionsByDate: account.missionsByDate || {},
    learning: account.learning || {},
    activities: Array.isArray(account.activities) ? account.activities : [],
  };
}

export function addXP(account, quantidade, tipo, descricao) {
  const safeAccount = withProgress(account);
  const previousLevel = safeAccount.stats.nivel;
  const now = new Date();
  const activeDate = todayKey(now);
  const nextStats = updateStreak({
    ...safeAccount.stats,
    xp: safeAccount.stats.xp + quantidade,
  }, activeDate);
  const normalizedStats = normalizeStats(nextStats);

  return {
    account: {
      ...safeAccount,
      stats: normalizedStats,
      activities: [
        {
          id: generateId("act"),
          tipo,
          descricao,
          xpGanho: quantidade,
          createdAt: now.toISOString(),
        },
        ...safeAccount.activities,
      ].slice(0, 80),
    },
    levelUp: normalizedStats.nivel > previousLevel,
    novoNivel: normalizedStats.nivel,
  };
}

export function getMissionList(account = requireCurrentAccount()) {
  const safeAccount = withProgress(account);
  const date = todayKey();
  const completed = safeAccount.missionsByDate[date] || {};

  return dailyMissionsSeed.map((mission) => ({
    ...mission,
    concluida: Boolean(completed[mission.id]),
  }));
}

export function getModuleList(account = requireCurrentAccount()) {
  const safeAccount = withProgress(account);

  return learningModulesSeed.map((module) => {
    const completedLessons = safeAccount.learning[module.id]?.completedLessons || [];

    return {
      ...module,
      aulas: module.lessons.length,
      concluidas: completedLessons.length,
      percentual: Math.round((completedLessons.length / module.lessons.length) * 100),
    };
  });
}

export function getModuleById(moduleId, account = requireCurrentAccount()) {
  const module = learningModulesSeed.find((item) => item.id === moduleId);
  if (!module) return null;

  const completedLessons = withProgress(account).learning[module.id]?.completedLessons || [];

  return {
    ...module,
    aulas: module.lessons.length,
    concluidas: completedLessons.length,
    percentual: Math.round((completedLessons.length / module.lessons.length) * 100),
    lessons: module.lessons.map((lesson) => ({
      ...lesson,
      concluida: completedLessons.includes(lesson.id),
    })),
  };
}

export function getAchievements(account = requireCurrentAccount()) {
  const safeAccount = withProgress(account);
  const modules = getModuleList(safeAccount);
  const vidaMarinha = modules.find((module) => module.id === "vida-marinha");

  const conditions = {
    "primeira-missao": safeAccount.stats.missoesConcluidas >= 1,
    "guardiao-do-mar": safeAccount.stats.missoesConcluidas >= 10,
    "sequencia-tres": safeAccount.stats.sequenciaDias >= 3,
    "vida-marinha": vidaMarinha?.percentual === 100,
    "mil-xp": safeAccount.stats.xp >= 1000,
    "nivel-cinco": safeAccount.stats.nivel >= 5,
  };

  return achievementsSeed.map((achievement) => ({
    ...achievement,
    obtida: Boolean(conditions[achievement.id]),
  }));
}

export function weeklyGraph(account = requireCurrentAccount()) {
  const safeAccount = withProgress(account);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    return date;
  });

  return days.map((date) => {
    const key = todayKey(date);
    const xp = safeAccount.activities
      .filter((activity) => todayKey(new Date(activity.createdAt)) === key)
      .reduce((total, activity) => total + activity.xpGanho, 0);

    return {
      data: key,
      dia: date.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", ""),
      xp,
    };
  });
}

function updateStreak(stats, activeDate) {
  if (stats.lastActiveDate === activeDate) {
    return { ...stats, lastActiveDate: activeDate };
  }

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = todayKey(yesterday);
  const continued = stats.lastActiveDate === yesterdayKey;

  return {
    ...stats,
    sequenciaDias: continued ? stats.sequenciaDias + 1 : 1,
    lastActiveDate: activeDate,
  };
}
