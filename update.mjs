// C:\bazar02\update.mjs — BazaarPulse v4.1 Bilingual
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';

const ROOT = process.cwd();
const F = {};

// ═══════════════════════════════════════════════════════
// MIDDLEWARE — add x-pathname header
// ═══════════════════════════════════════════════════════
F['middleware.ts'] = `import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const p = request.nextUrl.pathname;
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-pathname', p);

  if (p === '/login' || p.startsWith('/api/auth') || p.startsWith('/_next')) {
    return NextResponse.next({ request: { headers: requestHeaders } });
  }
  const session = request.cookies.get('bp_session')?.value;
  if (!session) {
    if (p.startsWith('/api/')) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    return NextResponse.redirect(new URL('/login', request.url));
  }
  return NextResponse.next({ request: { headers: requestHeaders } });
}
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };`;

// ═══════════════════════════════════════════════════════
// LIB — i18n, lang-server, format
// ═══════════════════════════════════════════════════════
F['lib/lang-server.ts'] = `import { cookies } from 'next/headers';
import type { Lang } from './types';
export function getLang(): Lang {
  return cookies().get('bp_lang')?.value === 'en' ? 'en' : 'fa';
}`;

F['lib/format.ts'] = `import type { Lang } from './types';
export function fmtNum(n: number, max = 0, lang: Lang = 'fa'): string {
  if (!isFinite(n)) return '—';
  return new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US', { maximumFractionDigits: max }).format(n);
}
export function fmtPrice(n: number, unit: 'toman'|'usd'|'index', lang: Lang = 'fa'): string {
  const num = fmtNum(n, unit === 'usd' ? 2 : 0, lang);
  if (unit === 'usd') return '$' + num;
  if (unit === 'index') return num;
  return num + (lang === 'fa' ? ' تومان' : ' T');
}
export function fmtPct(p: number|null|undefined, lang: Lang = 'fa'): string {
  if (p == null || !isFinite(p)) return '—';
  const a = new Intl.NumberFormat(lang === 'fa' ? 'fa-IR' : 'en-US', { maximumFractionDigits: 2, minimumFractionDigits: 2 }).format(Math.abs(p));
  return (p > 0 ? '+' : p < 0 ? '−' : '') + a + (lang === 'fa' ? '٪' : '%');
}`;

F['lib/i18n.tsx'] = `'use client';
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import type { Lang } from './types';
export type { Lang };

const D = {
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
export function t(lang: Lang, k: K): string { return (D[lang] as any)[k] || k; }

type C = { lang: Lang; setLang: (l: Lang) => void; t: (k: K) => string };
const Ctx = createContext<C>({ lang: 'fa', setLang: () => {}, t: (k) => D.fa[k] });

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
  const tr = (k: K) => t(lang, k);
  return <Ctx.Provider value={{ lang, setLang, t: tr }}>{children}</Ctx.Provider>;
}
export const useLang = () => useContext(Ctx);`;

// ═══════════════════════════════════════════════════════
// LAYOUT — fontsource + lang cookie
// ═══════════════════════════════════════════════════════
F['app/layout.tsx'] = `import './globals.css';
import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/500.css';
import '@fontsource/vazirmatn/700.css';
import '@fontsource/vazirmatn/800.css';
import '@fontsource/vazirmatn/900.css';
import type { Metadata } from 'next';
import { headers, cookies } from 'next/headers';
import { LangProvider } from '@/lib/i18n';
import Sidebar from '@/components/Sidebar';
import Topbar from '@/components/Topbar';
import type { Lang } from '@/lib/types';

export const metadata: Metadata = { title: 'BazaarPulse' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const pathname = headers().get('x-pathname') || '';
  const isLogin = pathname === '/login';
  const langCookie = cookies().get('bp_lang')?.value;
  const lang: Lang = langCookie === 'en' ? 'en' : 'fa';
  const dir = lang === 'fa' ? 'rtl' : 'ltr';

  if (isLogin) {
    return (
      <html lang={lang} dir={dir}>
        <body><LangProvider initialLang={lang}>{children}</LangProvider></body>
      </html>
    );
  }
  return (
    <html lang={lang} dir={dir}>
      <body>
        <LangProvider initialLang={lang}>
          <div className="app-layout">
            <Sidebar />
            <div className="main-content">
              <Topbar />
              {children}
            </div>
          </div>
        </LangProvider>
      </body>
    </html>
  );
}`;

// ═══════════════════════════════════════════════════════
// COMPONENTS — Topbar, Sidebar, LoginForm
// ═══════════════════════════════════════════════════════
F['components/Topbar.tsx'] = `'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLang } from '@/lib/i18n';

export default function Topbar() {
  const [date, setDate] = useState('');
  const [user, setUser] = useState<any>(null);
  const router = useRouter();
  const { lang, setLang, t } = useLang();

  useEffect(() => {
    try {
      setDate(new Intl.DateTimeFormat(lang === 'fa' ? 'fa-IR-u-ca-persian' : 'en-GB', { dateStyle: 'medium' }).format(new Date()));
    } catch { setDate(''); }
    fetch('/api/auth/me').then(r => r.ok ? r.json() : null).then(d => setUser(d?.user)).catch(() => {});
  }, [lang]);

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login'); router.refresh();
  }
  function toggleLang() {
    setLang(lang === 'fa' ? 'en' : 'fa');
    router.refresh();
  }

  return (
    <div className="topbar">
      <div className="topbar-left">
        <div style={{ fontSize: '13px', fontWeight: 700, color: '#fff' }}>{t('appName')}</div>
      </div>
      <div className="topbar-right">
        <span className="topbar-date">{date}</span>
        {user && <span className="topbar-user">{t('welcome')} <b>{user.name}</b></span>}
        <button className="lang-btn" onClick={toggleLang}>{t('langBtn')}</button>
        <button className="topbar-btn" onClick={logout}>{t('logout')}</button>
      </div>
    </div>
  );
}`;

F['components/Sidebar.tsx'] = `'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLang } from '@/lib/i18n';

export default function Sidebar() {
  const path = usePathname();
  const { t } = useLang();
  const items = [
    { href: '/', label: t('navDashboard'), icon: '📊' },
    { href: '/asset/gold_18k', label: t('navGold'), icon: '🥇' },
    { href: '/asset/usd_irr', label: t('navFx'), icon: '💵' },
    { href: '/asset/tse_index', label: t('navStock'), icon: '📈' },
    { href: '/asset/btc_usd', label: t('navCrypto'), icon: '₿' },
    { href: '/asset/usdt_usd', label: t('navTether'), icon: '💚' },
  ];
  const tools = [
    { href: '/settings', label: t('navSettings'), icon: '⚙️' },
    { href: '/admin', label: t('navAdmin'), icon: '👥' },
  ];
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-mark">📊</div>
        <div>
          <div className="logo-text">{t('appName')}</div>
          <div className="logo-sub">{t('tagline')}</div>
        </div>
      </div>
      <div className="nav-title">{t('navMarkets')}</div>
      {items.map((it) => (
        <Link key={it.href} href={it.href} className={'nav-item' + (path === it.href ? ' active' : '')}>
          <span className="ico">{it.icon}</span>{it.label}
        </Link>
      ))}
      <div className="nav-sep"></div>
      <div className="nav-title">{t('navTools')}</div>
      {tools.map((it) => (
        <Link key={it.href} href={it.href} className={'nav-item' + (path === it.href ? ' active' : '')}>
          <span className="ico">{it.icon}</span>{it.label}
        </Link>
      ))}
    </aside>
  );
}`;

F['components/LoginForm.tsx'] = `'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLang } from '@/lib/i18n';

export default function LoginForm() {
  const { t, lang, setLang } = useLang();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) { const d = await res.json(); setError(d.error || t('loginErrWrong')); return; }
      router.push('/'); router.refresh();
    } catch { setError(t('loginErrConn')); }
    finally { setLoading(false); }
  }

  return (
    <div className="login-box">
      <button className="lang-btn" style={{ position: 'absolute', top: '16px', right: '16px', padding: '4px 10px', fontSize: '11px' }} onClick={() => setLang(lang === 'fa' ? 'en' : 'fa')} type="button">
        {t('langBtn')}
      </button>
      <div className="login-logo"><div className="logo-mark" style={{ width: '44px', height: '44px', fontSize: '22px' }}>📊</div></div>
      <div className="login-title">{t('appName')}</div>
      <div className="login-sub">{t('loginSub')}</div>
      {error && <div className="ferror">{error}</div>}
      <form onSubmit={submit}>
        <div className="fgroup">
          <label className="flabel">{t('loginEmail')}</label>
          <input className="finput" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="admin@bazaar.local" required dir="ltr" />
        </div>
        <div className="fgroup">
          <label className="flabel">{t('loginPwd')}</label>
          <input className="finput" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required dir="ltr" />
        </div>
        <button type="submit" className="fbtn" disabled={loading}>{loading ? t('loginLoading') : t('loginBtn')}</button>
      </form>
      <div className="fhint"><code>{t('loginHint')}</code></div>
    </div>
  );
}`;

// ═══════════════════════════════════════════════════════
// COMPONENTS — Ticker, AssetChart, IndicatorList (bilingual)
// ═══════════════════════════════════════════════════════
F['components/Ticker.tsx'] = `'use client';
import { useLang } from '@/lib/i18n';
import { fmtPrice, fmtPct } from '@/lib/format';

export default function Ticker({ cards }: { cards: any[] }) {
  const { lang } = useLang();
  const items = cards.filter((c: any) => c.quote);
  if (!items.length) return <div className="ticker-bar" />;
  const html = items.map((c: any, i: number) => {
    const up = (c.quote.changePct || 0) >= 0;
    return (
      <div className="ticker-item" key={i}>
        <span className="t-sym">{c.symbol}</span>
        <span className="t-pr">{fmtPrice(c.quote.price, c.quote.unit, lang)}</span>
        <span className={'t-cg ' + (up ? 'up' : 'dn')}>{up ? '▲' : '▼'} {fmtPct(c.quote.changePct, lang)}</span>
      </div>
    );
  });
  return <div className="ticker-bar"><div className="ticker-track">{html}{html}</div></div>;
}`;

F['components/IndicatorList.tsx'] = `'use client';
import { useLang } from '@/lib/i18n';
import { fmtNum } from '@/lib/format';
import type { Indicators, Candle } from '@/lib/types';

function ln(a: (number|null)[]): number|null { for (let i = a.length-1; i >= 0; i--) if (a[i] != null) return a[i]; return null; }

export default function IndicatorList({ indicators, candles, price }: { indicators: Indicators; candles: Candle[]; price: number }) {
  const { lang, t } = useLang();
  const last = candles[candles.length-1];
  const lastRsi = ln(indicators.rsi);
  const lastMacd = ln(indicators.macdLine);
  const lastStoch = ln(indicators.stochK);
  const lastAtr = ln(indicators.atr);
  const lastMa20 = ln(indicators.ma20);
  const lastMa50 = ln(indicators.ma50);
  const lastAdx = ln(indicators.adx);
  const lastBbU = ln(indicators.bbUpper);
  const lastBbL = ln(indicators.bbLower);
  const lastObv = indicators.obv[indicators.obv.length-1] || 0;
  const vol = last.volume;
  const bbSt = lastBbU && lastBbL ? (price > lastBbU ? t('indAbove') : price < lastBbL ? t('indBelow') : t('indInside')) : '—';
  const bbSig = lastBbU && lastBbL ? (price > lastBbU ? 'bear' : price < lastBbL ? 'bull' : 'neu') : 'neu';
  const rows = [
    { name: 'RSI (14)', val: lastRsi?.toFixed(1) ?? '—', sig: lastRsi == null ? 'neu' : lastRsi > 70 ? 'bear' : lastRsi < 30 ? 'bull' : 'neu', color: '#ff9800' },
    { name: 'MACD', val: lastMacd == null ? '—' : (lastMacd >= 0 ? '+' : '') + lastMacd.toFixed(0), sig: lastMacd == null ? 'neu' : lastMacd >= 0 ? 'bull' : 'bear', color: '#2962ff' },
    { name: 'Bollinger', val: bbSt, sig: bbSig, color: '#06b6d4' },
    { name: 'MA (20)', val: lastMa20 != null ? fmtNum(lastMa20, 0, 'en') : '—', sig: lastMa20 == null ? 'neu' : price > lastMa20 ? 'bull' : 'bear', color: '#3b82f6' },
    { name: 'MA (50)', val: lastMa50 != null ? fmtNum(lastMa50, 0, 'en') : '—', sig: lastMa50 == null ? 'neu' : price > lastMa50 ? 'bull' : 'bear', color: '#ff9800' },
    { name: 'Stochastic', val: lastStoch?.toFixed(1) ?? '—', sig: lastStoch == null ? 'neu' : lastStoch > 80 ? 'bear' : lastStoch < 20 ? 'bull' : 'neu', color: '#ec4899' },
    { name: 'ATR (14)', val: lastAtr != null ? fmtNum(lastAtr, 0, 'en') : '—', sig: 'neu', color: '#089981' },
    { name: 'ADX (14)', val: lastAdx?.toFixed(1) ?? '—', sig: lastAdx == null ? 'neu' : lastAdx > 25 ? 'bull' : 'neu', color: '#9ca3af' },
    { name: 'OBV', val: (lastObv >= 0 ? '+' : '') + (lastObv/1e9).toFixed(1) + 'B', sig: 'neu', color: '#a855f7' },
    { name: t('kpiVol'), val: vol > 1e9 ? (vol/1e9).toFixed(1)+'B' : vol > 1e6 ? (vol/1e6).toFixed(1)+'M' : vol.toFixed(0), sig: 'neu', color: '#f97316' },
  ];
  const buy = rows.filter(r => r.sig === 'bull').length;
  const sell = rows.filter(r => r.sig === 'bear').length;
  const neu = rows.filter(r => r.sig === 'neu').length;
  const marker = (sell / rows.length) * 100;
  const lbl = (s: string) => s === 'bull' ? '▲ ' + t('sigBuy') : s === 'bear' ? '▼ ' + t('sigSell') : '● ' + t('sigNeu');
  return (
    <>
      <div className="scard">
        <div className="sttl">{t('indRating')}</div>
        <div className="gauge">
          <span className="glb">{t('indSell')}</span>
          <div className="gbar"><div className="gmk" style={{ left: marker + '%' }}></div></div>
          <span className="glb">{t('indBuy')}</span>
        </div>
        <div className="gcnt">
          <div className="gci"><div className="c sell">{fmtNum(sell, 0, lang)}</div><div className="l">{t('indSell')}</div></div>
          <div className="gci"><div className="c neu">{fmtNum(neu, 0, lang)}</div><div className="l">{t('indNeutral')}</div></div>
          <div className="gci"><div className="c buy">{fmtNum(buy, 0, lang)}</div><div className="l">{t('indBuy')}</div></div>
        </div>
      </div>
      <div className="scard" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="sttl" style={{ padding: '12px 14px 8px', margin: 0 }}>{t('indTitle')}</div>
        <div className="ilist">
          {rows.map((r, i) => (
            <div key={i} className="irow">
              <div className="il"><span className="idot" style={{ background: r.color }}></span><span className="inm">{r.name}</span></div>
              <div className="ir"><span className={'iv ' + r.sig}>{r.val}</span><span className={'isig ' + r.sig}>{lbl(r.sig)}</span></div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}`;

// ═══════════════════════════════════════════════════════
// APP PAGES — bilingual (server-side)
// ═══════════════════════════════════════════════════════
F['app/page.tsx'] = `import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getSessionUser, checkAccess } from '@/lib/auth';
import { getDashboard } from '@/lib/market-data';
import { THEME_COLORS } from '@/lib/assets';
import { fmtPrice, fmtPct, fmtNum } from '@/lib/format';
import { getLang } from '@/lib/lang-server';
import { t } from '@/lib/i18n';
import Ticker from '@/components/Ticker';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const user = getSessionUser();
  if (!user) redirect('/login');
  const access = checkAccess(user);
  const lang = getLang();
  if (!access.ok) {
    return (
      <div className="content">
        <div className="empty-box">
          <div style={{ fontSize: '24px', marginBottom: '8px' }}>⛔</div>
          <div style={{ fontSize: '14px', fontWeight: 700, color: '#fff', marginBottom: '8px' }}>{t(lang, 'noAccess')}</div>
          <div>{access.message}</div>
        </div>
      </div>
    );
  }
  const data = await getDashboard();
  const cards = data.cards;
  const upC = cards.filter(c => c.quote && (c.quote.changePct || 0) >= 0).length;
  const dnC = cards.filter(c => c.quote && (c.quote.changePct || 0) < 0).length;
  const volTxt = lang === 'fa' ? '۴۲.۵ میلیارد' : '42.5 B';
  return (
    <>
      <Ticker cards={cards} />
      <div className="content">
        <div className="page-title">{t(lang, 'dashTitle')}</div>
        <div className="page-sub">{t(lang, 'dashSub')}</div>
        <div className="kpi-strip">
          <div className="kpi-item"><div className="kpi-label">{t(lang, 'kpiUp')}</div><div className="kpi-val up">{fmtNum(upC, 0, lang)}</div></div>
          <div className="kpi-item"><div className="kpi-label">{t(lang, 'kpiDown')}</div><div className="kpi-val dn">{fmtNum(dnC, 0, lang)}</div></div>
          <div className="kpi-item"><div className="kpi-label">{t(lang, 'kpiVol')}</div><div className="kpi-val">{volTxt}</div></div>
        </div>
        <div className="mgrid">
          {cards.map((c, i) => {
            const color = THEME_COLORS[c.theme];
            const up = c.quote ? (c.quote.changePct || 0) >= 0 : false;
            const sp = c.sparkline || [];
            const mn = sp.length ? Math.min(...sp) : 0;
            const mx = sp.length ? Math.max(...sp) : 1;
            const rg = mx - mn || 1;
            const path = sp.length > 1 ? 'M ' + sp.map((v, idx) => ((idx/(sp.length-1))*240).toFixed(1)+','+(64-((v-mn)/rg)*64).toFixed(1)).join(' L ') : '';
            const area = path ? path + ' L 240,64 L 0,64 Z' : '';
            const name = lang === 'fa' ? c.nameFa : c.nameEn;
            const st = c.status === 'live' ? t(lang, 'stLive') : c.status === 'demo' ? t(lang, 'stDemo') : t(lang, 'stNa');
            return (
              <Link key={c.assetId} href={'/asset/' + c.assetId} className="tile">
                <div className="tile-h">
                  <div className="tile-sym-w">
                    <span className="tile-ico">{c.icon}</span>
                    <div><div className="tile-sym">{c.symbol}</div><div className="tile-nm">{name}</div></div>
                  </div>
                  <span className={'tile-st ' + (c.status === 'live' ? 'lv' : c.status === 'demo' ? 'dm' : 'na')}>{st}</span>
                </div>
                {c.quote ? (
                  <>
                    <div className="tile-pr" style={{ color: c.status === 'demo' ? color : '#fff' }}>{fmtPrice(c.quote.price, c.quote.unit, lang)}</div>
                    <div><span className={'tile-cg ' + (up ? 'up' : 'dn')}>{up ? '▲' : '▼'} {fmtPct(c.quote.changePct, lang)}</span></div>
                    <div className="tile-ch">
                      <svg viewBox="0 0 240 64" preserveAspectRatio="none">
                        <defs><linearGradient id={'g'+i} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity=".3"/><stop offset="100%" stopColor={color} stopOpacity="0"/></linearGradient></defs>
                        {area && <path d={area} fill={'url(#g'+i+')'}/>}
                        {path && <path className="ln" d={path} stroke={color} pathLength={1}/>}
                      </svg>
                    </div>
                  </>
                ) : (
                  <div style={{ color: '#f23645', fontSize: '11px', padding: '20px 0', lineHeight: 1.6 }}>{c.reason}</div>
                )}
                <div className="tile-f">
                  <span><span className={'sdot ' + (c.status === 'live' ? 'lv' : 'dm')}></span>{c.quote ? c.quote.source : '—'}</span>
                  <span>{st}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </>
  );
}`;

F['app/asset/[assetId]/page.tsx'] = `import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import { getSessionUser } from '@/lib/auth';
import { getAsset } from '@/lib/assets';
import { getAssetDetail } from '@/lib/market-data';
import { fmtPrice, fmtPct } from '@/lib/format';
import { getLang } from '@/lib/lang-server';
import { t } from '@/lib/i18n';
import AssetChart from '@/components/AssetChart';
import IndicatorList from '@/components/IndicatorList';
import type { Range } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function Page({ params, searchParams }: { params: { assetId: string }; searchParams: { range?: string } }) {
  const user = getSessionUser();
  if (!user) redirect('/login');
  const asset = getAsset(params.assetId);
  if (!asset) notFound();
  const range = (searchParams.range || '1M') as Range;
  const data = await getAssetDetail(params.assetId, range);
  const lang = getLang();
  if (!data) {
    return (
      <div className="content">
        <Link href="/" style={{ color: '#787b86', fontSize: '12px', display: 'inline-block', marginBottom: '16px' }}>← {t(lang, 'back')}</Link>
        <div className="empty-box"><div style={{ fontSize: '24px', marginBottom: '8px' }}>⚠️</div><div style={{ fontSize: '14px', fontWeight: 700, color: '#fff', marginBottom: '8px' }}>{t(lang, 'notFound')}</div></div>
      </div>
    );
  }
  const q = data.quote;
  const up = (q.changePct || 0) >= 0;
  const name = lang === 'fa' ? data.nameFa : data.nameEn;
  return (
    <div className="content">
      <Link href="/" style={{ color: '#787b86', fontSize: '12px', display: 'inline-block', marginBottom: '12px' }}>← {t(lang, 'back')}</Link>
      <div className="ih">
        <div className="ih-l">
          <span className="ih-ico">{asset.icon}</span>
          <div>
            <div className="ih-nm">{name}</div>
            <div className="ih-sym">{asset.symbol} · {lang === 'fa' ? asset.nameEn : asset.nameFa}</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px' }}>
          <span className="ih-pr">{fmtPrice(q.price, q.unit, lang)}</span>
          <span className={'ih-cg ' + (up ? 'up' : 'dn')}>{up ? '▲' : '▼'} {fmtPct(q.changePct, lang)}</span>
        </div>
        <div style={{ fontSize: '10px', color: '#787b86' }}>{t(lang, 'source')}: {q.source}</div>
      </div>
      <div className="dgrid">
        <div className="cpanel"><AssetChart candles={data.candles} indicators={data.indicators} assetId={data.assetId} range={range} theme={data.theme} /></div>
        <aside className="rrail"><IndicatorList indicators={data.indicators} candles={data.candles} price={q.price} /></aside>
      </div>
    </div>
  );
}`;

F['app/settings/page.tsx'] = `import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { getLang } from '@/lib/lang-server';
import { t } from '@/lib/i18n';

export const dynamic = 'force-dynamic';

export default function Page() {
  const user = getSessionUser();
  if (!user) redirect('/login');
  const lang = getLang();
  const isFa = lang === 'fa';
  const rows = [
    ['🥇 ' + (isFa ? 'طلای ۱۸ عیار' : 'Gold 18K'), '24ayar.gold', isFa ? 'هر ۶۰ ثانیه' : '60s', isFa ? 'زنده' : 'Live', 'ok'],
    ['💵 ' + (isFa ? 'دلار آمریکا' : 'USD'), 'Navasan', isFa ? 'هر ۳۰ دقیقه' : '30m', isFa ? 'زنده' : 'Live', 'ok'],
    ['📈 ' + (isFa ? 'شاخص کل' : 'TSE Index'), 'TSETMC', isFa ? 'هر ۶۰ ثانیه' : '60s', isFa ? 'IP ایران' : 'Iran IP', 'ok'],
    ['₿ ' + (isFa ? 'بیت‌کوین' : 'Bitcoin'), 'CoinGecko', isFa ? 'هر ۶۰ ثانیه' : '60s', isFa ? 'زنده' : 'Live', 'ok'],
    ['💚 ' + (isFa ? 'تتر' : 'Tether'), 'CoinGecko', isFa ? 'هر ۶۰ ثانیه' : '60s', isFa ? 'زنده' : 'Live', 'ok'],
    ['🚗 ' + (isFa ? 'خودرو' : 'Car'), 'demo', isFa ? 'روزانه' : 'Daily', 'DEMO', 'user'],
    ['🏠 ' + (isFa ? 'مسکن' : 'Housing'), 'demo', isFa ? 'روزانه' : 'Daily', 'DEMO', 'user'],
    ['💼 ' + (isFa ? 'صندوق‌ها' : 'Funds'), 'demo', isFa ? 'روزانه' : 'Daily', 'DEMO', 'user'],
  ];
  return (
    <div className="content">
      <div className="page-title">{t(lang, 'settingsTitle')}</div>
      <div className="page-sub">{t(lang, 'settingsSub')}</div>
      <div className="settings-box" style={{ marginTop: '20px' }}>
        <div className="settings-head">📊 {isFa ? 'منابع داده' : 'Data Sources'}</div>
        <div className="settings-body">
          <table className="settings-table">
            <thead><tr><th>{isFa ? 'بازار' : 'Market'}</th><th>{isFa ? 'منبع' : 'Source'}</th><th>{isFa ? 'فرکانس' : 'Freq'}</th><th>{isFa ? 'نوع' : 'Type'}</th></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}><td>{r[0]}</td><td><code>{r[1]}</code></td><td>{r[2]}</td><td><span className={'pill ' + r[4]}>{r[3]}</span></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="settings-box">
        <div className="settings-head">🧮 {isFa ? 'فرمول‌ها' : 'Formulas'}</div>
        <div className="settings-body" style={{ lineHeight: 2 }}>
          <div><b style={{ color: '#60a5fa' }}>RSI:</b> <code>100 - 100/(1 + avgGain/avgLoss)</code></div>
          <div><b style={{ color: '#60a5fa' }}>MACD:</b> <code>EMA(12) - EMA(26)</code></div>
          <div><b style={{ color: '#60a5fa' }}>Bollinger:</b> <code>SMA(20) ± 2·σ</code></div>
          <div><b style={{ color: '#60a5fa' }}>Stochastic:</b> <code>(C-L14)/(H14-L14)·100</code></div>
          <div><b style={{ color: '#60a5fa' }}>ATR:</b> <code>SMA(TR, 14)</code></div>
        </div>
      </div>
    </div>
  );
}`;

F['app/admin/page.tsx'] = `import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { getLang } from '@/lib/lang-server';
import { t } from '@/lib/i18n';
import AdminPanel from '@/components/AdminPanel';

export const dynamic = 'force-dynamic';

export default function Page() {
  const user = getSessionUser();
  if (!user) redirect('/login');
  const lang = getLang();
  if (user.role !== 'admin') {
    return (
      <div className="content">
        <div className="empty-box">
          <div style={{ fontSize: '24px', marginBottom: '8px' }}>⛔</div>
          <div style={{ fontSize: '14px', fontWeight: 700, color: '#fff' }}>{t(lang, 'adminNoAccess')}</div>
        </div>
      </div>
    );
  }
  const users = db().prepare('SELECT id,email,name,role,access_from_date,access_to_date,access_from_time,access_to_time,created_at FROM users ORDER BY id DESC').all();
  return (
    <div className="content">
      <div className="page-title">{t(lang, 'adminTitle')}</div>
      <div className="page-sub">{t(lang, 'adminSub')}</div>
      <div style={{ marginTop: '20px' }}>
        <AdminPanel initialUsers={users as any} currentUserId={user.id} />
      </div>
    </div>
  );
}`;

F['components/AdminPanel.tsx'] = `'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLang } from '@/lib/i18n';

interface U { id: number; email: string; name: string; role: string; access_from_date: string|null; access_to_date: string|null; access_from_time: string|null; access_to_time: string|null; }

export default function AdminPanel({ initialUsers, currentUserId }: { initialUsers: U[]; currentUserId: number }) {
  const router = useRouter();
  const { t, lang } = useLang();
  const [users, setUsers] = useState<U[]>(initialUsers);
  const [editing, setEditing] = useState<U|null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<any>({ email: '', name: '', password: '', role: 'user', access_from_date: '', access_to_date: '', access_from_time: '', access_to_time: '' });
  const [error, setError] = useState('');

  function openCreate() { setEditing(null); setCreating(true); setError(''); setForm({ email: '', name: '', password: '', role: 'user', access_from_date: '', access_to_date: '', access_from_time: '', access_to_time: '' }); }
  function openEdit(u: U) { setEditing(u); setCreating(true); setError(''); setForm({ email: u.email, name: u.name, password: '', role: u.role, access_from_date: u.access_from_date||'', access_to_date: u.access_to_date||'', access_from_time: u.access_from_time||'', access_to_time: u.access_to_time||'' }); }
  function close() { setCreating(false); setEditing(null); setError(''); }

  async function save() {
    setError('');
    try {
      const res = editing
        ? await fetch('/api/admin/users/' + editing.id, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) })
        : await fetch('/api/admin/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      if (!res.ok) { const d = await res.json(); setError(d.error || 'Error'); return; }
      close();
      const r = await fetch('/api/admin/users'); const d = await r.json();
      setUsers(d.users); router.refresh();
    } catch { setError('Connection error'); }
  }
  async function del(id: number) {
    if (!confirm(lang === 'fa' ? 'حذف شود؟' : 'Delete?')) return;
    const r = await fetch('/api/admin/users/' + id, { method: 'DELETE' });
    if (r.ok) { const rr = await fetch('/api/admin/users'); const d = await rr.json(); setUsers(d.users); router.refresh(); }
  }

  function status(u: U) {
    if (u.role === 'admin') return { cls: 'ok', label: t('adminStatusOk') };
    const now = new Date(); const td = now.toISOString().slice(0, 10);
    if (u.access_from_date && td < u.access_from_date) return { cls: 'off', label: t('adminStatusOff') };
    if (u.access_to_date && td > u.access_to_date) return { cls: 'off', label: t('adminStatusOff') };
    const h = parseInt(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tehran', hour: '2-digit', hour12: false }).format(now), 10);
    if (u.access_from_time && h < parseInt(u.access_from_time.split(':')[0], 10)) return { cls: 'off', label: t('adminStatusOff') };
    if (u.access_to_time && h >= parseInt(u.access_to_time.split(':')[0], 10)) return { cls: 'off', label: t('adminStatusOff') };
    return { cls: 'ok', label: t('adminStatusOk') };
  }

  return (
    <>
      <div className="admin-head">
        <div style={{ fontSize: '11px', color: '#787b86' }}>{users.length}</div>
        <button className="admin-btn" onClick={openCreate}>{t('adminNew')}</button>
      </div>
      <table className="admin-table">
        <thead>
          <tr>
            <th>{t('adminName')}</th><th>{t('adminEmail')}</th><th>{t('adminRole')}</th>
            <th>{t('adminFromDate')}</th><th>{t('adminToDate')}</th>
            <th>{t('adminFromTime')}</th><th>{t('adminToTime')}</th>
            <th>{t('adminStatus')}</th><th></th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => {
            const s = status(u);
            return (
              <tr key={u.id}>
                <td><b style={{ color: '#fff' }}>{u.name}</b></td>
                <td style={{ direction: 'ltr', fontSize: '11px' }}>{u.email}</td>
                <td><span className={'pill ' + u.role}>{u.role === 'admin' ? t('adminRoleAdmin') : t('adminRoleUser')}</span></td>
                <td style={{ direction: 'ltr', fontSize: '11px' }}>{u.access_from_date || '—'}</td>
                <td style={{ direction: 'ltr', fontSize: '11px' }}>{u.access_to_date || '—'}</td>
                <td style={{ direction: 'ltr', fontSize: '11px' }}>{u.access_from_time || '—'}</td>
                <td style={{ direction: 'ltr', fontSize: '11px' }}>{u.access_to_time || '—'}</td>
                <td><span className={'pill ' + s.cls}>{s.label}</span></td>
                <td>
                  <button className="admin-btn sec" style={{ padding: '4px 10px', fontSize: '11px' }} onClick={() => openEdit(u)}>{t('adminEdit')}</button>
                  {u.id !== currentUserId && <button className="admin-btn danger" style={{ padding: '4px 10px', fontSize: '11px', marginRight: '4px' }} onClick={() => del(u.id)}>{t('adminDelete')}</button>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {creating && (
        <div className="modal-bg" onClick={close}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">{editing ? t('adminEdit') : t('adminNew')}</div>
            {error && <div className="ferror">{error}</div>}
            <div className="form-row">
              <div className="fgroup"><label className="flabel">{t('adminName')}</label><input className="finput" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="fgroup"><label className="flabel">{t('adminEmail')}</label><input className="finput" type="email" value={form.email} disabled={!!editing} onChange={(e) => setForm({ ...form, email: e.target.value })} dir="ltr" /></div>
            </div>
            <div className="fgroup"><label className="flabel">{t('adminPwd')} {editing ? t('adminPwdKeep') : ''}</label><input className="finput" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} dir="ltr" /></div>
            <div className="fgroup"><label className="flabel">{t('adminRole')}</label>
              <select className="finput" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                <option value="user">{t('adminRoleUser')}</option><option value="admin">{t('adminRoleAdmin')}</option>
              </select>
            </div>
            <div className="form-row">
              <div className="fgroup"><label className="flabel">{t('adminFromDate')}</label><input className="finput" type="date" value={form.access_from_date} onChange={(e) => setForm({ ...form, access_from_date: e.target.value })} /></div>
              <div className="fgroup"><label className="flabel">{t('adminToDate')}</label><input className="finput" type="date" value={form.access_to_date} onChange={(e) => setForm({ ...form, access_to_date: e.target.value })} /></div>
            </div>
            <div className="form-row">
              <div className="fgroup"><label className="flabel">{t('adminFromTime')}</label><input className="finput" type="time" value={form.access_from_time} onChange={(e) => setForm({ ...form, access_from_time: e.target.value })} /></div>
              <div className="fgroup"><label className="flabel">{t('adminToTime')}</label><input className="finput" type="time" value={form.access_to_time} onChange={(e) => setForm({ ...form, access_to_time: e.target.value })} /></div>
            </div>
            <div className="form-actions">
              <button className="admin-btn sec" onClick={close}>{t('adminCancel')}</button>
              <button className="admin-btn" onClick={save}>{editing ? t('adminSave') : t('adminCreate')}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}`;

F['components/AssetChart.tsx'] = `'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLang } from '@/lib/i18n';
import type { Candle, Indicators, Range } from '@/lib/types';
import { fmtNum } from '@/lib/format';

export default function AssetChart({ candles, indicators, assetId, range }: { candles: Candle[]; indicators: Indicators; assetId: string; range: Range; theme: string; }) {
  const router = useRouter();
  const { t } = useLang();
  const [tool, setTool] = useState('cursor');
  const wrapRef = useRef<HTMLDivElement>(null);
  const drawRef = useRef<SVGSVGElement>(null);
  const drawingRef = useRef(false);
  const tempRef = useRef<SVGLineElement|null>(null);

  const RANGES: { v: Range; l: string }[] = [
    { v: '1d', l: t('r1d') }, { v: '1w', l: t('r1w') }, { v: '1M', l: t('r1M') },
    { v: '3M', l: t('r3M') }, { v: '6M', l: t('r6M') }, { v: '1Y', l: t('r1Y') }, { v: '3Y', l: t('r3Y') },
  ];

  useEffect(() => {
    const w = wrapRef.current, draw = drawRef.current;
    if (!w || !draw) return;
    function getPt(e: MouseEvent) {
      const r = w!.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * 1000, y: ((e.clientY - r.top) / r.height) * 380 };
    }
    function down(e: MouseEvent) {
      if (tool === 'cursor') return;
      e.preventDefault();
      const p = getPt(e);
      const NS = 'http://www.w3.org/2000/svg';
      const ln = document.createElementNS(NS, 'line');
      ln.setAttribute('stroke', '#60a5fa'); ln.setAttribute('stroke-width', '1.5');
      if (tool === 'hline') { ln.setAttribute('x1', '0'); ln.setAttribute('x2', '1000'); ln.setAttribute('y1', String(p.y)); ln.setAttribute('y2', String(p.y)); ln.setAttribute('stroke-dasharray', '5,3'); draw.appendChild(ln); return; }
      if (tool === 'vline') { ln.setAttribute('y1', '0'); ln.setAttribute('y2', '380'); ln.setAttribute('x1', String(p.x)); ln.setAttribute('x2', String(p.x)); ln.setAttribute('stroke-dasharray', '5,3'); draw.appendChild(ln); return; }
      ln.setAttribute('x1', String(p.x)); ln.setAttribute('y1', String(p.y)); ln.setAttribute('x2', String(p.x)); ln.setAttribute('y2', String(p.y));
      draw.appendChild(ln); tempRef.current = ln; drawingRef.current = true;
    }
    function move(e: MouseEvent) {
      if (!drawingRef.current || !tempRef.current) return;
      const p = getPt(e);
      tempRef.current.setAttribute('x2', String(p.x)); tempRef.current.setAttribute('y2', String(p.y));
    }
    function up() { drawingRef.current = false; tempRef.current = null; }
    w.addEventListener('mousedown', down); w.addEventListener('mousemove', move); window.addEventListener('mouseup', up);
    return () => { w.removeEventListener('mousedown', down); w.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); };
  }, [tool]);

  function clearDrawings() { if (drawRef.current) drawRef.current.innerHTML = ''; }
  function changeRange(r: Range) { router.push('/asset/' + assetId + '?range=' + r); }

  const W = 1000, H = 380;
  const pad = { top: 24, right: 16, bottom: 24, left: 64 };
  const cw = (W - pad.left - pad.right) / candles.length;
  const bodyW = cw * 0.65;
  const minP = Math.min(...candles.map(c => c.low));
  const maxP = Math.max(...candles.map(c => c.high));
  const rangeP = maxP - minP || 1;
  const yP = (p: number) => pad.top + (H - pad.top - pad.bottom) - ((p - minP) / rangeP) * (H - pad.top - pad.bottom);

  const grid: JSX.Element[] = [];
  for (let i = 0; i <= 4; i++) {
    const yy = pad.top + ((H - pad.top - pad.bottom) / 4) * i;
    const pv = maxP - (rangeP / 4) * i;
    grid.push(<line key={'gl'+i} x1={pad.left} y1={yy} x2={W-pad.right} y2={yy} stroke="rgba(255,255,255,.04)" strokeWidth="1"/>);
    grid.push(<text key={'gt'+i} x={pad.left-8} y={yy+4} fill="#565a66" fontSize="10" textAnchor="end">{fmtNum(pv, 0, 'en')}</text>);
  }

  const cndEls = candles.map((c, i) => {
    const x = pad.left + i * cw + cw/2;
    const up = c.close >= c.open;
    const color = up ? '#089981' : '#f23645';
    const bt = yP(Math.max(c.open, c.close));
    const bb = yP(Math.min(c.open, c.close));
    const bh = Math.max(2, bb - bt);
    return (
      <g key={i} className="cnd" style={{ animationDelay: (0.04 + i*0.025)+'s', transformOrigin: x+'px '+bb+'px' }}>
        <line x1={x} y1={yP(c.high)} x2={x} y2={yP(c.low)} stroke={color} strokeWidth="1.2"/>
        <rect x={x-bodyW/2} y={bt} width={bodyW} height={bh} fill={color} rx="1"/>
      </g>
    );
  });

  const ma20Pts = candles.map((c, i) => { const v = indicators.ma20[i]; return v == null ? null : pad.left+i*cw+cw/2+','+yP(v); }).filter(Boolean).join(' L ');
  const ma50Pts = candles.map((c, i) => { const v = indicators.ma50[i]; return v == null ? null : pad.left+i*cw+cw/2+','+yP(v); }).filter(Boolean).join(' L ');
  const lastRsi = (() => { for (let i = indicators.rsi.length-1; i >= 0; i--) if (indicators.rsi[i] != null) return indicators.rsi[i]; return null; })();
  const lastMacd = (() => { for (let i = indicators.macdLine.length-1; i >= 0; i--) if (indicators.macdLine[i] != null) return indicators.macdLine[i]; return null; })();
  const rsiPath = indicators.rsi.map((v, i) => v == null ? null : (i/(indicators.rsi.length-1)*240).toFixed(1)+','+(90-(v/100)*90).toFixed(1)).filter(Boolean).join(' L ');
  const macdBars: JSX.Element[] = [];
  const macdLinePath = (() => { const vals = indicators.macdLine.filter((x): x is number => x != null); if (!vals.length) return ''; const mx = Math.max(...vals.map(Math.abs)) || 1; return indicators.macdLine.map((v, i) => v == null ? null : (i/(indicators.macdLine.length-1)*240).toFixed(1)+','+(45-(v/mx)*40).toFixed(1)).filter(Boolean).join(' L '); })();
  { const vals = indicators.macdHist.filter((x): x is number => x != null); const mx = Math.max(...vals.map(Math.abs)) || 1; indicators.macdHist.forEach((v, i) => { if (v == null) return; const x = (i/(indicators.macdHist.length-1))*240; const y = 45-(v/mx)*40; const h = Math.abs(y-45); macdBars.push(<rect key={i} x={x-1.5} y={Math.min(y,45)} width="3" height={h} fill={v >= 0 ? '#089981' : '#f23645'} opacity=".7"/>); }); }

  return (
    <>
      <div className="ctb">
        <div className="rtabs">{RANGES.map((r) => (<button key={r.v} className={'rbtn'+(r.v === range ? ' active' : '')} onClick={() => changeRange(r.v)}>{r.l}</button>))}</div>
        <div className="dtools">
          <button className={'tbtn'+(tool === 'cursor' ? ' active' : '')} onClick={() => setTool('cursor')} title={t('toolCursor')}>🖱️</button>
          <button className={'tbtn'+(tool === 'trendline' ? ' active' : '')} onClick={() => setTool('trendline')} title={t('toolTrend')}>📈</button>
          <button className={'tbtn'+(tool === 'hline' ? ' active' : '')} onClick={() => setTool('hline')} title={t('toolH')}>➖</button>
          <button className={'tbtn'+(tool === 'vline' ? ' active' : '')} onClick={() => setTool('vline')} title={t('toolV')}>📏</button>
          <button className="tbtn" onClick={clearDrawings} title={t('toolClear')}>🗑️</button>
        </div>
      </div>
      <div className="chw" ref={wrapRef}>
        <div className="chlg">
          <span><span className="lgd" style={{ background: '#089981' }}></span> {t('bull')}</span>
          <span><span className="lgd" style={{ background: '#f23645' }}></span> {t('bear')}</span>
          <span><span className="lgd" style={{ background: '#2962ff' }}></span> MA20</span>
          <span><span className="lgd" style={{ background: '#ff9800' }}></span> MA50</span>
        </div>
        <svg viewBox={'0 0 '+W+' '+H} preserveAspectRatio="none">
          {grid}
          {cndEls}
          {ma20Pts && <path d={'M '+ma20Pts} fill="none" stroke="#2962ff" strokeWidth="1.6" opacity=".9" className="cnd" style={{ animationDelay: '.85s' }}/>}
          {ma50Pts && <path d={'M '+ma50Pts} fill="none" stroke="#ff9800" strokeWidth="1.6" opacity=".9" className="cnd" style={{ animationDelay: '1s' }}/>}
        </svg>
        <svg ref={drawRef} viewBox={'0 0 '+W+' '+H} preserveAspectRatio="none" style={{ position: 'absolute', inset: 0, pointerEvents: tool === 'cursor' ? 'none' : 'auto' }}></svg>
      </div>
      <div className="ipanes">
        <div className="ipane">
          <div className="ip-h"><div className="ip-t"><span className="ip-d" style={{ background: '#ff9800' }}></span> RSI (14)</div><span className={'ip-v '+(lastRsi == null ? 'neu' : lastRsi > 70 ? 'bear' : lastRsi < 30 ? 'bull' : 'neu')}>{lastRsi == null ? '—' : lastRsi.toFixed(1)}</span></div>
          <div className="ip-c"><svg viewBox="0 0 240 90" preserveAspectRatio="none"><line x1="0" y1="27" x2="240" y2="27" stroke="rgba(242,54,69,.25)" strokeDasharray="3,3" strokeWidth="1"/><line x1="0" y1="63" x2="240" y2="63" stroke="rgba(8,153,129,.25)" strokeDasharray="3,3" strokeWidth="1"/>{rsiPath && <path d={'M '+rsiPath} fill="none" stroke="#ff9800" strokeWidth="1.5"/>}</svg></div>
        </div>
        <div className="ipane">
          <div className="ip-h"><div className="ip-t"><span className="ip-d" style={{ background: '#2962ff' }}></span> MACD</div><span className={'ip-v '+(lastMacd == null ? 'neu' : lastMacd >= 0 ? 'bull' : 'bear')}>{lastMacd == null ? '—' : (lastMacd >= 0 ? '+' : '') + lastMacd.toFixed(0)}</span></div>
          <div className="ip-c"><svg viewBox="0 0 240 90" preserveAspectRatio="none"><line x1="0" y1="45" x2="240" y2="45" stroke="rgba(255,255,255,.08)" strokeWidth="1"/>{macdBars}{macdLinePath && <path d={'M '+macdLinePath} fill="none" stroke="#2962ff" strokeWidth="1.2" opacity=".9"/>}</svg></div>
        </div>
      </div>
    </>
  );
}`;

// Write all
let n = 0;
for (const [p, c] of Object.entries(F)) {
  const full = join(ROOT, p);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, c, 'utf8');
  n++;
  console.log('  [' + String(n).padStart(2) + '/' + Object.keys(F).length + '] ' + p);
}
console.log('\n✅ Done: ' + n + ' files updated');