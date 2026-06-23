const STORAGE_KEY = "ecomar:v1";
const SESSION_KEY = "ecomar:session:v1";
const VERSION = 1;

function emptyState() {
  return {
    version: VERSION,
    accounts: [],
  };
}

export function readState() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return emptyState();

    const parsed = JSON.parse(stored);
    if (parsed?.version !== VERSION || !Array.isArray(parsed.accounts)) {
      return emptyState();
    }

    return parsed;
  } catch {
    return emptyState();
  }
}

export function writeState(state) {
  const safeState = {
    version: VERSION,
    accounts: Array.isArray(state.accounts) ? state.accounts : [],
  };

  localStorage.setItem(STORAGE_KEY, JSON.stringify(safeState));
  return safeState;
}

export function getSessionAccountId() {
  try {
    return sessionStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function setSessionAccountId(accountId) {
  sessionStorage.setItem(SESSION_KEY, accountId);
}

export function clearSession() {
  sessionStorage.removeItem(SESSION_KEY);
}

export function findAccountById(accountId) {
  return readState().accounts.find((account) => account.id === accountId) || null;
}

export function findAccountByEmail(email) {
  return readState().accounts.find((account) => account.email === email) || null;
}

export function updateAccount(accountId, updater) {
  const state = readState();
  const index = state.accounts.findIndex((account) => account.id === accountId);

  if (index < 0) {
    throw new Error("Conta não encontrada.");
  }

  const current = state.accounts[index];
  const updated = {
    ...updater(current),
    updatedAt: new Date().toISOString(),
  };

  const nextState = {
    ...state,
    accounts: state.accounts.map((account, accountIndex) => (
      accountIndex === index ? updated : account
    )),
  };

  writeState(nextState);
  return updated;
}

export function insertAccount(account) {
  const state = readState();
  const nextState = {
    ...state,
    accounts: [...state.accounts, account],
  };

  writeState(nextState);
  return account;
}
