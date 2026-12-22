// C:\bazar02\fix-i18n.mjs
import { writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();

// ═════════════════════════════════════════════════════
// 1) lib/dict.ts — server-safe dictionary (NO 'use client')
// ═════════════════════════════════════════════════════
writeFileSync(join(ROOT, 'lib/dict.ts'), `import type { Lang } from './types';

export const D = {
  fa: {
    appName: 'بازارپالس', tagline: 'پایشگر چندبازاری ایران',
    back: 'بازگشت', source: 'منبع', logout: 'خروج', welcome: 'خوش آمدید', langBtn: 'English',
    navMarkets: 'بازارها', navTools: 'ابزارها',
    navDashboard: 'داشبورد', navGold: 'طلا و سکه', navFx: 'ارز',
    navStock: 'بورس ایران', navCrypto: 'ارز دیجیتال', navTether: 'تتر',
    navSettings: 'تنظیمات', navAdmin: 'مدیریت کاربران',
    dashTitle: 'داشبورد بازار', dashSub: 'نمای کلی ۸ بازار اصلی',
    kpiUp: 'صعودی', kpiDown: 'نزولی', kpiVol: 'حجم معاملات',
    stLive: 'زنده', stDemo: 'نمایشی', stNa: 'ناموجود',
    r1d: 'روزانه', r1w: 'هفتگی', r1M: 'ماهانه', r3M: '۳ ماهه', r6M: '۶ ماهه', r1Y: 'سالانه', r3Y: '۳ ساله',
    bull: 'صعودی', bear: 'نزولی',
    toolCursor: 'مکان‌نما', toolTrend: 'خط روند', toolH: 'خط افقی', toolV: 'خط عمودی', toolClear: 'پاک کردن',
    indTitle: 'اندیکاتورها', indRating: 'امتیاز تکنیکال',
    indSell: 'فروش', indNeutral: 'خنثی', indBuy: 'خرید',
    sigBuy: 'خرید', sigSell: 'فروش', sigNeu: 'خنثی',
    indAbove: 'بالای بالا', indBelow: 'زیر پایین', indInside: 'داخل باند',
    loginSub: 'برای دسترسی وارد شوید', loginEmail: 'ایمیل', loginPwd: 'رمز عبور',
    loginBtn: 'ورود', loginLoading: 'در حال ورود...',
    loginHint: 'admin@bazaar.local / admin123', loginErrWrong: 'ایمیل یا رمز اشتباه است', loginErrConn: 'خطا در ارتباط',
    settingsTitle: 'تنظیمات', settingsSub: 'منابع داده و فرمول‌ها',
    adminTitle: 'مدیریت کاربران', adminSub: 'تعریف کاربر و دسترسی',
    adminNew: '+ کاربر جدید', adminEdit: 'ویرایش', adminDelete: 'حذف',
    adminRole: 'نقش', adminRoleAdmin: 'مدیر', adminRoleUser: 'کاربر',
    adminStatus: 'وضعیت', adminStatusOk: 'فعال', adminStatusOff: 'غیرفعال',
    adminFromDate: 'از تاریخ', adminToDate: 'تا تاریخ', adminFromTime: 'از ساعت', adminToTime: 'تا ساعت',
    adminCancel: 'انصراف', adminSave: 'ذخیره', adminCreate: 'ایجاد',
    adminName: 'نام', adminEmail: 'ایمیل', adminPwd: 'رمز عبور', adminPwdKeep: '(خالی = بدون تغییر)',
    adminNoAccess: 'دسترسی محدود',
    notFound: 'داده در دسترس نیست', emptyData: 'داده‌ای موجود نیست', noAccess: 'دسترسی غیرفعال',
  },
  en: {
    appName: 'BazaarPulse', tagline: 'Iranian Multi-Asset Monitor',
    back: 'Back', source: 'Source', logout: 'Logout', welcome: 'Welcome', langBtn: 'فارسی',
    navMarkets: 'Markets', navTools: 'Tools',
    navDashboard: 'Dashboard', navGold: 'Gold', navFx: 'Currency',
    navStock: 'Iran Stock', navCrypto: 'Crypto', navTether: 'Tether',
    navSettings: 'Settings', navAdmin: 'Users',
    dashTitle: 'Market Dashboard', dashSub: 'Overview of 8 major markets',
    kpiUp: 'Rising', kpiDown: 'Falling', kpiVol: 'Volume',
    stLive: 'LIVE', stDemo: 'DEMO', stNa: 'N/A',
    r1d: 'Daily', r1w: 'Weekly', r1M: 'Monthly', r3M: '3M', r6M: '6M', r1Y: 'Yearly', r3Y: '3Y',
    bull: 'Bull', bear: 'Bear',
    toolCursor: 'Cursor', toolTrend: 'Trend', toolH: 'Horizontal', toolV: 'Vertical', toolClear: 'Clear',
    indTitle: 'Indicators', indRating: 'Technical Rating',
    indSell: 'Sell', indNeutral: 'Neutral', indBuy: 'Buy',
    sigBuy: 'Buy', sigSell: 'Sell', sigNeu: 'Neutral',
    indAbove: 'Above upper', indBelow: 'Below lower', indInside: 'Inside band',
    loginSub: 'Sign in to continue', loginEmail: 'Email', loginPwd: 'Password',
    loginBtn: 'Sign in', loginLoading: 'Signing in...',
    loginHint: 'admin@bazaar.local / admin123', loginErrWrong: 'Invalid credentials', loginErrConn: 'Connection error',
    settingsTitle: 'Settings', settingsSub: 'Data sources and formulas',
    adminTitle: 'User Management', adminSub: 'Create users and access',
    adminNew: '+ New User', adminEdit: 'Edit', adminDelete: 'Delete',
    adminRole: 'Role', adminRoleAdmin: 'Admin', adminRoleUser: 'User',
    adminStatus: 'Status', adminStatusOk: 'Active', adminStatusOff: 'Inactive',
    adminFromDate: 'From date', adminToDate: 'To date', adminFromTime: 'From time', adminToTime: 'To time',
    adminCancel: 'Cancel', adminSave: 'Save', adminCreate: 'Create',
    adminName: 'Name', adminEmail: 'Email', adminPwd: 'Password', adminPwdKeep: '(blank = unchanged)',
    adminNoAccess: 'Access denied',
    notFound: 'Data unavailable', emptyData: 'No data', noAccess: 'Access disabled',
  },
} as const;

export type K = keyof typeof D.fa;

export function t(lang: Lang, k: K): string {
  return (D[lang] as any)[k] || k;
}
`, 'utf8');

// ═════════════════════════════════════════════════════
// 2) lib/i18n.tsx — client context only (imports t from dict)
// ═════════════════════════════════════════════════════
writeFileSync(join(ROOT, 'lib/i18n.tsx'), `'use client';
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import type { Lang } from './types';
import { t as dictT, type K } from './dict';

export type { K };

type C = { lang: Lang; setLang: (l: Lang) => void; t: (k: K) => string };
const Ctx = createContext<C>({ lang: 'fa', setLang: () => {}, t: (k) => dictT('fa', k) });

export function LangProvider({ children, initialLang }: { children: ReactNode; initialLang: Lang }) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
  }, [lang]);

  function setLang(l: Lang) {
    document.cookie = 'bp_lang=' + l + '; path=/; max-age=31536000; SameSite=Lax';
    setLangState(l);
  }

  const tr = (k: K) => dictT(lang, k);

  return <Ctx.Provider value={{ lang, setLang, t: tr }}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);
`, 'utf8');

// ═════════════════════════════════════════════════════
// 3) Patch server pages: import t from lib/dict (not lib/i18n)
// ═════════════════════════════════════════════════════
const pages = [
  'app/page.tsx',
  'app/asset/[assetId]/page.tsx',
  'app/settings/page.tsx',
  'app/admin/page.tsx',
];

for (const p of pages) {
  try {
    const path = join(ROOT, p);
    let c = readFileSync(path, 'utf8');
    const before = c;
    c = c.replace(
      "import { t } from '@/lib/i18n';",
      "import { t } from '@/lib/dict';"
    );
    if (c !== before) {
      writeFileSync(path, c, 'utf8');
      console.log('  patched ' + p);
    } else {
      console.log('  already ok or no match: ' + p);
    }
  } catch (e) {
    console.log('  skipped ' + p + ': ' + e.message);
  }
}

console.log('');
console.log('DONE');