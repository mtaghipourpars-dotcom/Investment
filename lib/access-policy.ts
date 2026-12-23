import type {
  AccessPolicy,
  AppPageId,
  AuthorizationDecision,
  EffectivePermissions,
  RoleRecord,
  SupportedAction,
  UserAccountRecord,
} from './access-types';

export const DEFAULT_TIME_ZONE = 'Asia/Tehran';

// Authoritative bootstrapped Primary Admin identity (never stores passwords or secrets)
export const BOOTSTRAPPED_PRIMARY_ADMIN_EMAIL = 'mtaghipourpars@gmail.com';

export const ALL_PAGE_IDS: readonly AppPageId[] = [
  'home',
  'analytics',
  'technical',
  'fundamental',
  'models-investment',
  'models-trading',
  'risk',
  'portfolio',
  'career',
  'alerts',
  'assets',
  'settings',
];

const PAGE_ID_SET = new Set<string>(ALL_PAGE_IDS);

export const PAGE_METADATA: Record<AppPageId, { labelEn: string; labelFa: string; path: string }> = {
  home: { labelEn: 'Investment Types (13)', labelFa: 'انواع سرمایه‌گذاری (۱۳)', path: '/' },
  analytics: { labelEn: 'Analytical Pulse', labelFa: 'داشبورد تحلیلی', path: '/analytics' },
  technical: { labelEn: 'Technical Screener', labelFa: 'تکنیکال و اسکرینر', path: '/technical' },
  fundamental: { labelEn: 'Fundamentals & Codal', labelFa: 'تحلیل بنیادی و کدال', path: '/fundamental' },
  'models-investment': { labelEn: 'Investment Models', labelFa: 'مدل‌های سرمایه‌گذاری', path: '/models/investment' },
  'models-trading': { labelEn: 'Trading Models', labelFa: 'مدل‌های معاملاتی', path: '/models/trading' },
  risk: { labelEn: 'Risk Assessment', labelFa: 'آزمون ریسک', path: '/risk' },
  portfolio: { labelEn: 'Portfolio & Watchlist', labelFa: 'پرتفوی و واچ‌لیست', path: '/portfolio' },
  career: { labelEn: 'Career & Paper Trade', labelFa: 'مسیر شغلی و XP', path: '/career' },
  alerts: { labelEn: 'Alerts', labelFa: 'آلرت‌ها', path: '/alerts' },
  assets: { labelEn: 'Asset Detail Charts', labelFa: 'صفحات جزئیات دارایی', path: '/asset/*' },
  settings: { labelEn: 'Settings & Sources', labelFa: 'تنظیمات و منابع داده', path: '/settings' },
};

export const SUPPORTED_ACTIONS: readonly SupportedAction[] = [
  'screener.run',
  'models.run',
  'portfolio.write',
  'alerts.write',
  'career.trade',
  'risk.assess',
  'settings.appearance',
];

const ACTION_SET = new Set<string>(SUPPORTED_ACTIONS);

export const ACTION_METADATA: Record<
  SupportedAction,
  { labelEn: string; labelFa: string; pageId: AppPageId }
> = {
  'screener.run': {
    labelEn: 'Run technical & fundamental screener',
    labelFa: 'اجرای اسکرینر تکنیکال و بنیادی',
    pageId: 'technical',
  },
  'models.run': {
    labelEn: 'Run investment & trading models',
    labelFa: 'اجرای مدل‌های سرمایه‌گذاری و معاملاتی',
    pageId: 'models-investment',
  },
  'portfolio.write': {
    labelEn: 'Edit portfolio & watchlist',
    labelFa: 'ویرایش پرتفوی و واچ‌لیست',
    pageId: 'portfolio',
  },
  'alerts.write': {
    labelEn: 'Create & manage alerts',
    labelFa: 'ایجاد و مدیریت آلرت‌ها',
    pageId: 'alerts',
  },
  'career.trade': {
    labelEn: 'Run paper trades & quests',
    labelFa: 'انجام معاملات آزمایشی و مأموریت‌ها',
    pageId: 'career',
  },
  'risk.assess': {
    labelEn: 'Submit risk assessment',
    labelFa: 'ثبت آزمون ریسک‌سنجی',
    pageId: 'risk',
  },
  'settings.appearance': {
    labelEn: 'Change display language preferences',
    labelFa: 'تغییر تنظیمات ظاهری و زبان',
    pageId: 'settings',
  },
};

export function routeToPageId(pathname: string): AppPageId | 'admin' | null {
  const p = (pathname || '/').split('?')[0];
  if (p === '/admin' || p.startsWith('/admin/')) return 'admin';
  if (p === '/') return 'home';
  if (p.startsWith('/analytics')) return 'analytics';
  if (p.startsWith('/technical')) return 'technical';
  if (p.startsWith('/fundamental')) return 'fundamental';
  if (p.startsWith('/models/investment')) return 'models-investment';
  if (p.startsWith('/models/trading')) return 'models-trading';
  if (p.startsWith('/risk')) return 'risk';
  if (p.startsWith('/portfolio')) return 'portfolio';
  if (p.startsWith('/career')) return 'career';
  if (p.startsWith('/alerts')) return 'alerts';
  if (p.startsWith('/asset/')) return 'assets';
  if (p.startsWith('/settings')) return 'settings';
  return null;
}

export function createDefaultAccessPolicy(timeZone = DEFAULT_TIME_ZONE): AccessPolicy {
  const now = new Date();
  const year = now.getUTCFullYear();
  const startDate = `${year}-01-01`;
  const endDate = `${year + 2}-12-31`;
  return {
    startDate,
    endDate,
    permittedWeekdays: [0, 1, 2, 3, 4, 5, 6],
    dailyStartTime: '00:00',
    dailyEndTime: '23:59',
    timeZone,
  };
}

export function normalizeEmail(email: string): string {
  return String(email || '').trim().toLowerCase();
}

export function isValidSafeId(id: string): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && /^[a-zA-Z0-9_\-]+$/.test(id);
}

export function isValidEmail(email: string): boolean {
  const norm = normalizeEmail(email);
  return norm.length >= 3 && norm.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(norm);
}

export function isValidDateStr(d: string): boolean {
  return typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
}

export function isValidTimeStr(t: string): boolean {
  return typeof t === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
}

export function isPrimaryAdminEmail(email?: string | null, configuredAdminEmail?: string): boolean {
  const norm = normalizeEmail(email || '');
  if (!norm) return false;
  if (norm === normalizeEmail(BOOTSTRAPPED_PRIMARY_ADMIN_EMAIL)) return true;
  if (configuredAdminEmail && norm === normalizeEmail(configuredAdminEmail)) return true;
  return false;
}

export function validateAccessPolicy(policy: unknown): policy is AccessPolicy {
  if (!policy || typeof policy !== 'object') return false;
  const p = policy as Partial<AccessPolicy>;
  if (!isValidDateStr(String(p.startDate || '')) || !isValidDateStr(String(p.endDate || ''))) return false;
  if (String(p.startDate) > String(p.endDate)) return false;
  if (!isValidTimeStr(String(p.dailyStartTime || '')) || !isValidTimeStr(String(p.dailyEndTime || ''))) return false;
  if (String(p.dailyStartTime) > String(p.dailyEndTime)) return false;
  if (!Array.isArray(p.permittedWeekdays) || p.permittedWeekdays.length < 1 || p.permittedWeekdays.length > 7) return false;
  for (const d of p.permittedWeekdays) {
    if (typeof d !== 'number' || !Number.isInteger(d) || d < 0 || d > 6) return false;
  }
  if (typeof p.timeZone !== 'string' || p.timeZone.length < 1 || p.timeZone.length > 64) return false;
  return true;
}

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function getZonedDateParts(
  nowMs: number,
  timeZone: string
): { date: string; time: string; weekday: number } | null {
  try {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const parts = fmt.formatToParts(new Date(nowMs));
    const get = (type: string) => parts.find((p) => p.type === type)?.value || '';
    const hourRaw = get('hour');
    const hour = hourRaw === '24' ? '00' : hourRaw.padStart(2, '0');
    const minute = get('minute').padStart(2, '0');
    const weekday = WEEKDAY_MAP[get('weekday')];
    if (weekday === undefined) return null;
    return {
      date: `${get('year')}-${get('month').padStart(2, '0')}-${get('day').padStart(2, '0')}`,
      time: `${hour}:${minute}`,
      weekday,
    };
  } catch {
    return null;
  }
}

export function evaluateAccessPolicy(
  policy: AccessPolicy | null | undefined,
  nowMs: number
): { allowed: boolean; reason: AuthorizationDecision['reason'] } {
  if (!validateAccessPolicy(policy)) {
    return { allowed: false, reason: 'INVALID_ACCESS_POLICY' };
  }
  const zoned = getZonedDateParts(nowMs, policy.timeZone);
  if (!zoned) {
    return { allowed: false, reason: 'INVALID_ACCESS_POLICY' };
  }
  if (zoned.date < policy.startDate) {
    return { allowed: false, reason: 'BEFORE_START_DATE' };
  }
  if (zoned.date > policy.endDate) {
    return { allowed: false, reason: 'AFTER_END_DATE' };
  }
  if (!policy.permittedWeekdays.includes(zoned.weekday)) {
    return { allowed: false, reason: 'WEEKDAY_NOT_PERMITTED' };
  }
  if (zoned.time < policy.dailyStartTime || zoned.time > policy.dailyEndTime) {
    return { allowed: false, reason: 'OUTSIDE_PERMITTED_HOURS' };
  }
  return { allowed: true, reason: 'OK' };
}

export function computeEffectivePermissions(
  isPrimaryAdmin: boolean,
  roles: RoleRecord[]
): EffectivePermissions {
  if (isPrimaryAdmin) {
    return {
      isAdmin: true,
      pages: [...ALL_PAGE_IDS],
      actions: [...SUPPORTED_ACTIONS],
    };
  }
  const pageSet = new Set<AppPageId>();
  const actionSet = new Set<SupportedAction>();
  for (const role of roles) {
    if (!role || !role.permissions) continue;
    if (Array.isArray(role.permissions.pages)) {
      for (const p of role.permissions.pages) {
        if (PAGE_ID_SET.has(p)) pageSet.add(p as AppPageId);
      }
    }
    if (Array.isArray(role.permissions.actions)) {
      for (const a of role.permissions.actions) {
        if (ACTION_SET.has(a)) actionSet.add(a as SupportedAction);
      }
    }
  }
  return {
    isAdmin: false,
    pages: ALL_PAGE_IDS.filter((p) => pageSet.has(p)),
    actions: SUPPORTED_ACTIONS.filter((a) => actionSet.has(a)),
  };
}

export interface AuthorizeAccessInput {
  isAuthenticated: boolean;
  emailVerified: boolean;
  isPrimaryAdmin: boolean;
  userRecord: UserAccountRecord | null;
  roles: RoleRecord[];
  requiredPage?: AppPageId;
  requiredAction?: SupportedAction;
  requireAdmin?: boolean;
  nowMs: number;
}

export function authorizeAccess(input: AuthorizeAccessInput): AuthorizationDecision {
  const emptyPerms: EffectivePermissions = { isAdmin: false, pages: [], actions: [] };
  if (!input.isAuthenticated) {
    return { allowed: false, status: 401, reason: 'UNAUTHENTICATED', effectivePermissions: emptyPerms };
  }
  if (!input.emailVerified) {
    return { allowed: false, status: 403, reason: 'EMAIL_NOT_VERIFIED', effectivePermissions: emptyPerms };
  }
  if (input.isPrimaryAdmin) {
    return {
      allowed: true,
      status: 200,
      reason: 'OK',
      effectivePermissions: computeEffectivePermissions(true, []),
    };
  }
  if (!input.userRecord) {
    return { allowed: false, status: 403, reason: 'ACCOUNT_NOT_PROVISIONED', effectivePermissions: emptyPerms };
  }
  if (input.userRecord.status === 'Inactive') {
    return { allowed: false, status: 403, reason: 'ACCOUNT_INACTIVE', effectivePermissions: emptyPerms };
  }
  if (input.userRecord.status === 'Suspended') {
    return { allowed: false, status: 403, reason: 'ACCOUNT_SUSPENDED', effectivePermissions: emptyPerms };
  }
  if (input.userRecord.status !== 'Active') {
    return { allowed: false, status: 403, reason: 'ACCOUNT_INACTIVE', effectivePermissions: emptyPerms };
  }
  const scheduleCheck = evaluateAccessPolicy(input.userRecord.accessPolicy, input.nowMs);
  if (!scheduleCheck.allowed) {
    return { allowed: false, status: 403, reason: scheduleCheck.reason, effectivePermissions: emptyPerms };
  }
  const assignedRoleSet = new Set(Array.isArray(input.userRecord.roles) ? input.userRecord.roles : []);
  const matchingRoles = input.roles.filter((r) => r && assignedRoleSet.has(r.roleId));
  const effectivePermissions = computeEffectivePermissions(false, matchingRoles);
  if (input.requireAdmin) {
    return { allowed: false, status: 403, reason: 'ADMIN_REQUIRED', effectivePermissions };
  }
  if (input.requiredPage && !effectivePermissions.pages.includes(input.requiredPage)) {
    return { allowed: false, status: 403, reason: 'PAGE_PERMISSION_DENIED', effectivePermissions };
  }
  if (input.requiredAction && !effectivePermissions.actions.includes(input.requiredAction)) {
    return { allowed: false, status: 403, reason: 'ACTION_PERMISSION_DENIED', effectivePermissions };
  }
  return {
    allowed: true,
    status: 200,
    reason: 'OK',
    effectivePermissions,
  };
}

export function slugifyRoleId(name: string): string {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return base || `role_${Date.now().toString(36)}`;
}

export async function emailToInviteId(email: string): Promise<string> {
  const normalized = normalizeEmail(email);
  const data = new TextEncoder().encode(normalized);
  const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hex = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  return `inv_${hex.slice(0, 32)}`;
}

export function generateLogId(prefix = 'log'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function describeDenialReason(reason: string, locale: 'en' | 'fa'): string {
  const map: Record<string, { en: string; fa: string }> = {
    UNAUTHENTICATED: {
      en: 'Please sign in to access BazaarPulse.',
      fa: 'لطفاً برای دسترسی به BazaarPulse وارد شوید.',
    },
    EMAIL_NOT_VERIFIED: {
      en: 'Your email address is not verified. Please click the verification link in your inbox and sign in again.',
      fa: 'نشانی ایمیل شما تأیید نشده است. لطفاً لینک تأیید ایمیل خود را باز کرده و دوباره وارد شوید.',
    },
    ACCOUNT_NOT_PROVISIONED: {
      en: 'Your account has not been provisioned by the Primary Admin. Public registration is disabled.',
      fa: 'حساب شما توسط مدیر اصلی ایجاد یا مجاز نشده است. ثبت‌نام عمومی غیرفعال است.',
    },
    ACCOUNT_INACTIVE: {
      en: 'Your account is inactive. Contact the Primary Admin.',
      fa: 'حساب کاربری شما غیرفعال است. با مدیر اصلی تماس بگیرید.',
    },
    ACCOUNT_SUSPENDED: {
      en: 'Your account is suspended. Contact the Primary Admin.',
      fa: 'حساب کاربری شما معلق شده است. با مدیر اصلی تماس بگیرید.',
    },
    INVALID_ACCESS_POLICY: {
      en: 'Access denied: access schedule policy is missing or invalid.',
      fa: 'دسترسی رد شد: سیاست زمان‌بندی دسترسی وجود ندارد یا نامعتبر است.',
    },
    BEFORE_START_DATE: {
      en: 'Access denied: your access start date has not begun yet.',
      fa: 'دسترسی رد شد: تاریخ شروع دسترسی شما هنوز فرا نرسیده است.',
    },
    AFTER_END_DATE: {
      en: 'Access denied: your access validity period has expired.',
      fa: 'دسترسی رد شد: بازه اعتبار دسترسی شما به پایان رسیده است.',
    },
    WEEKDAY_NOT_PERMITTED: {
      en: 'Access denied: access is not permitted on this weekday.',
      fa: 'دسترسی رد شد: در این روز از هفته مجاز به دسترسی نیستید.',
    },
    OUTSIDE_PERMITTED_HOURS: {
      en: 'Access denied: outside your permitted daily access hours.',
      fa: 'دسترسی رد شد: خارج از ساعات مجاز دسترسی روزانه هستید.',
    },
    ADMIN_REQUIRED: {
      en: 'Primary Admin privileges are required.',
      fa: 'این بخش نیازمند دسترسی مدیر اصلی است.',
    },
    PAGE_PERMISSION_DENIED: {
      en: 'You do not have permission to access this page.',
      fa: 'شما مجوز دسترسی به این صفحه را ندارید.',
    },
    ACTION_PERMISSION_DENIED: {
      en: 'You do not have permission to perform this action.',
      fa: 'شما مجوز انجام این عملیات را ندارید.',
    },
  };
  return map[reason]?.[locale] ?? (locale === 'fa' ? 'دسترسی غیرمجاز.' : 'Access denied.');
}