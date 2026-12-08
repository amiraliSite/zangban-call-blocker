export interface ContactBlockRule {
  id: string;
  contactName: string;
  phoneNumber: string;
  normalizedNumber: string;
  startTime: string; // HH:MM (24h)
  endTime: string;   // HH:MM (24h)
  daysOfWeek: number[]; // 0=Sun ... 6=Sat (JS Date.getDay)
  action: 'REJECT_BUSY';
  enabled: boolean;
  note?: string;
  createdAt: string;
}

export interface CallSimulationLog {
  id: string;
  callerPhone: string;
  callerName: string;
  checkedTime: string;
  checkedDay: number;
  blocked: boolean;
  reason: string;
  timestamp: string;
}

export interface SyncBundle {
  version: 1;
  app: 'zangban-callguard';
  exportedAt: string;
  ownerName: string;
  rules: ContactBlockRule[];
}

export const PERSIAN_DAYS: Array<{ day: number; shortLabel: string; label: string }> = [
  { day: 6, shortLabel: 'ش', label: 'شنبه' },
  { day: 0, shortLabel: 'ی', label: 'یکشنبه' },
  { day: 1, shortLabel: 'د', label: 'دوشنبه' },
  { day: 2, shortLabel: 'س', label: 'سه‌شنبه' },
  { day: 3, shortLabel: 'چ', label: 'چهارشنبه' },
  { day: 4, shortLabel: 'پ', label: 'پنج‌شنبه' },
  { day: 5, shortLabel: 'ج', label: 'جمعه' },
];

export const ALL_DAYS = [6, 0, 1, 2, 3, 4, 5];

export function toLatinDigits(input: string): string {
  return input
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
}

export function normalizePhoneNumber(raw: string): string {
  const latin = toLatinDigits(raw).trim();
  const hasPlus = latin.startsWith('+');
  const digitsOnly = latin.replace(/\D/g, '');

  if (!digitsOnly) return '';

  // Normalize Iranian mobile/landline formats to 09... or 0...
  if (digitsOnly.startsWith('0098') && digitsOnly.length >= 13) {
    return '0' + digitsOnly.slice(4);
  }
  if (digitsOnly.startsWith('98') && digitsOnly.length >= 12) {
    return '0' + digitsOnly.slice(2);
  }
  if (digitsOnly.length === 10 && digitsOnly.startsWith('9')) {
    return '0' + digitsOnly;
  }
  if (hasPlus && !digitsOnly.startsWith('98')) {
    return '+' + digitsOnly;
  }
  return digitsOnly;
}

export function formatPhoneDisplay(normalized: string): string {
  if (/^09\d{9}$/.test(normalized)) {
    return `${normalized.slice(0, 4)} ${normalized.slice(4, 7)} ${normalized.slice(7)}`;
  }
  return normalized;
}

export function timeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return Math.max(0, Math.min(23, h)) * 60 + Math.max(0, Math.min(59, m));
}

export function isTimeInWindow(currentTime: string, startTime: string, endTime: string): boolean {
  const curr = timeToMinutes(currentTime);
  const start = timeToMinutes(startTime);
  const end = timeToMinutes(endTime);

  if (start === end) {
    // Same start and end means 24h full-day rule
    return true;
  }
  if (start < end) {
    return curr >= start && curr <= end;
  }
  // Overnight window (e.g., 22:30 -> 07:30)
  return curr >= start || curr <= end;
}

export function evaluateIncomingCall(
  callerRawPhone: string,
  rules: ContactBlockRule[],
  checkTime: string,
  checkDay: number
): {
  blocked: boolean;
  action: 'REJECT_BUSY' | 'ALLOW';
  normalizedNumber: string;
  matchedRule?: ContactBlockRule;
  reason: string;
} {
  const normalized = normalizePhoneNumber(callerRawPhone);
  if (!normalized) {
    return {
      blocked: false,
      action: 'ALLOW',
      normalizedNumber: '',
      reason: 'شماره تماس معتبر وارد نشده است.',
    };
  }

  const matchingRules = rules.filter((r) => {
    const ruleNorm = r.normalizedNumber || normalizePhoneNumber(r.phoneNumber);
    return ruleNorm === normalized;
  });

  if (matchingRules.length === 0) {
    return {
      blocked: false,
      action: 'ALLOW',
      normalizedNumber: normalized,
      reason: 'این شماره در لیست زمان‌بندی‌شده شما ثبت نشده است؛ تماس به‌صورت عادی برقرار می‌شود.',
    };
  }

  for (const rule of matchingRules) {
    if (!rule.enabled) continue;
    if (!rule.daysOfWeek.includes(checkDay)) continue;
    if (isTimeInWindow(checkTime, rule.startTime, rule.endTime)) {
      return {
        blocked: true,
        action: 'REJECT_BUSY',
        normalizedNumber: normalized,
        matchedRule: rule,
        reason: `شماره «${rule.contactName}» در بازه ممنوعه ${rule.startTime} تا ${rule.endTime} قرار دارد — سرویس اندروید بلافاصله تماس را رد کرده و بوق اشغال ارسال می‌کند.`,
      };
    }
  }

  const firstRule = matchingRules[0];
  if (!firstRule.enabled) {
    return {
      blocked: false,
      action: 'ALLOW',
      normalizedNumber: normalized,
      matchedRule: firstRule,
      reason: `قانون مربوط به «${firstRule.contactName}» موقتاً غیرفعال است؛ گوشی زنگ می‌خورد.`,
    };
  }

  return {
    blocked: false,
    action: 'ALLOW',
    normalizedNumber: normalized,
    matchedRule: firstRule,
    reason: `ساعت ${checkTime} خارج از بازه مسدودسازی (${firstRule.startTime} تا ${firstRule.endTime}) یا روز انتخاب‌شده است؛ تماس برقرار می‌شود.`,
  };
}

export function createSyncBundle(ownerName: string, rules: ContactBlockRule[]): SyncBundle {
  return {
    version: 1,
    app: 'zangban-callguard',
    exportedAt: new Date().toISOString(),
    ownerName,
    rules,
  };
}

export function parseSyncBundle(jsonText: string): ContactBlockRule[] {
  const parsed = JSON.parse(jsonText) as Partial<SyncBundle> | ContactBlockRule[];
  const rawList = Array.isArray(parsed) ? parsed : parsed?.rules;
  if (!Array.isArray(rawList)) {
    throw new Error('فرمت فایل قوانین نامعتبر است.');
  }
  return rawList
    .filter((item) => item && typeof item.phoneNumber === 'string' && item.phoneNumber.trim().length >= 4)
    .map((item) => ({
      id: typeof item.id === 'string' && item.id ? item.id : crypto.randomUUID(),
      contactName: String(item.contactName || 'مخاطب بدون نام').slice(0, 60),
      phoneNumber: String(item.phoneNumber).slice(0, 24),
      normalizedNumber: normalizePhoneNumber(String(item.phoneNumber)),
      startTime: /^\d{2}:\d{2}$/.test(String(item.startTime)) ? String(item.startTime) : '14:00',
      endTime: /^\d{2}:\d{2}$/.test(String(item.endTime)) ? String(item.endTime) : '17:00',
      daysOfWeek: Array.isArray(item.daysOfWeek) && item.daysOfWeek.length > 0
        ? item.daysOfWeek.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
        : [...ALL_DAYS],
      action: 'REJECT_BUSY' as const,
      enabled: Boolean(item.enabled ?? true),
      note: typeof item.note === 'string' ? item.note.slice(0, 120) : undefined,
      createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
    }));
}

export const DEMO_SEED_RULES: ContactBlockRule[] = [
  {
    id: 'demo-work-1',
    contactName: 'دفتر شرکت (ساعات استراحت)',
    phoneNumber: '09123456789',
    normalizedNumber: '09123456789',
    startTime: '14:00',
    endTime: '17:00',
    daysOfWeek: [6, 0, 1, 2, 3],
    action: 'REJECT_BUSY',
    enabled: true,
    note: 'ارسال بوق اشغال در تایم استراحت بعدازظهر شنبه تا چهارشنبه',
    createdAt: '2026-12-01T10:00:00.000Z',
  },
  {
    id: 'demo-night-2',
    contactName: 'پشتیبان فروش شبانه',
    phoneNumber: '+989351112233',
    normalizedNumber: '09351112233',
    startTime: '22:30',
    endTime: '08:00',
    daysOfWeek: [...ALL_DAYS],
    action: 'REJECT_BUSY',
    enabled: true,
    note: 'مسدودسازی شبانه تا ۸ صبح تمام روزهای هفته',
    createdAt: '2026-12-02T14:30:00.000Z',
  },
];
