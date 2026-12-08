import {
  DEMO_SEED_RULES,
  type CallSimulationLog,
  type ContactBlockRule,
} from '@/lib/call-rules';

export interface UserAccount {
  id: string;
  fullName: string;
  identifier: string; // phone or email
  salt: string;
  passwordHash: string;
  createdAt: string;
}

export interface AuthSession {
  userId: string;
  fullName: string;
  identifier: string;
  isDemo?: boolean;
}

const ACCOUNTS_KEY = 'zangban_accounts_v1';
const SESSION_KEY = 'zangban_session_v1';

async function sha256Hex(text: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(text);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Safe fallback for non-secure local environments
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = (hash << 5) - hash + text.charCodeAt(i);
    hash |= 0;
  }
  return String(hash);
}

function generateSalt(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint8Array(12);
    crypto.getRandomValues(arr);
    return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return Math.random().toString(36).slice(2);
}

function readAccounts(): UserAccount[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ACCOUNTS_KEY);
    return raw ? (JSON.parse(raw) as UserAccount[]) : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: UserAccount[]) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

export function getCurrentSession(): AuthSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

function saveSession(session: AuthSession) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function logoutAccount() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(SESSION_KEY);
}

export async function registerAccount(params: {
  fullName: string;
  identifier: string;
  password: string;
}): Promise<AuthSession> {
  const cleanName = params.fullName.trim();
  const cleanId = params.identifier.trim().toLowerCase();
  if (cleanName.length < 2) {
    throw new Error('نام و نام خانوادگی حداقل باید ۲ کاراکتر باشد.');
  }
  if (cleanId.length < 4) {
    throw new Error('شماره موبایل یا ایمیل معتبر وارد کنید.');
  }
  if (params.password.length < 4) {
    throw new Error('رمز عبور حداقل باید ۴ کاراکتر باشد.');
  }

  const accounts = readAccounts();
  if (accounts.some((a) => a.identifier === cleanId)) {
    throw new Error('این شماره موبایل یا ایمیل قبلاً ثبت شده است. وارد حساب خود شوید.');
  }

  const salt = generateSalt();
  const passwordHash = await sha256Hex(`${salt}:${params.password}`);
  const account: UserAccount = {
    id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `usr_${Date.now()}`,
    fullName: cleanName,
    identifier: cleanId,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  accounts.push(account);
  writeAccounts(accounts);

  const session: AuthSession = {
    userId: account.id,
    fullName: account.fullName,
    identifier: account.identifier,
  };
  saveSession(session);
  return session;
}

export async function loginAccount(params: {
  identifier: string;
  password: string;
}): Promise<AuthSession> {
  const cleanId = params.identifier.trim().toLowerCase();
  const accounts = readAccounts();
  const found = accounts.find((a) => a.identifier === cleanId);
  if (!found) {
    throw new Error('حسابی با این مشخصات یافت نشد.');
  }

  const candidateHash = await sha256Hex(`${found.salt}:${params.password}`);
  if (candidateHash !== found.passwordHash) {
    throw new Error('رمز عبور اشتباه است.');
  }

  const session: AuthSession = {
    userId: found.id,
    fullName: found.fullName,
    identifier: found.identifier,
  };
  saveSession(session);
  return session;
}

export function loginDemoAccount(): AuthSession {
  const demoSession: AuthSession = {
    userId: 'demo-user-zangban',
    fullName: 'حساب آزمایشی زنگ‌بان',
    identifier: '09120000000',
    isDemo: true,
  };
  saveSession(demoSession);

  const rulesKey = `zangban_rules_${demoSession.userId}`;
  if (typeof window !== 'undefined' && !window.localStorage.getItem(rulesKey)) {
    window.localStorage.setItem(rulesKey, JSON.stringify(DEMO_SEED_RULES));
  }
  return demoSession;
}

export function loadUserRules(userId: string): ContactBlockRule[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(`zangban_rules_${userId}`);
    return raw ? (JSON.parse(raw) as ContactBlockRule[]) : [];
  } catch {
    return [];
  }
}

export function saveUserRules(userId: string, rules: ContactBlockRule[]) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(`zangban_rules_${userId}`, JSON.stringify(rules));
}

export function loadCallLogs(userId: string): CallSimulationLog[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(`zangban_logs_${userId}`);
    return raw ? (JSON.parse(raw) as CallSimulationLog[]) : [];
  } catch {
    return [];
  }
}

export function saveCallLogs(userId: string, logs: CallSimulationLog[]) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(`zangban_logs_${userId}`, JSON.stringify(logs.slice(0, 25)));
}
