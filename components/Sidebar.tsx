'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLang } from '@/lib/i18n';

function canSee(page: string, user: any) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  const pages = user.permitted_pages || [];
  if (pages.includes('*')) return true;
  for (const p of pages) {
    if (p === page) return true;
    if (p.endsWith('/*') && page.startsWith(p.slice(0, -1))) return true;
  }
  return false;
}

export default function Sidebar() {
  const path = usePathname();
  const { t, lang } = useLang();
  const isFa = lang === 'fa';
  const [me, setMe] = useState<any>(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setMe(d?.user || null))
      .catch(() => {});
  }, [path]);

  const coreItems = [
    { href: '/', label: isFa ? 'انواع سرمایه‌گذاری (۱۳)' : 'Investment Types', icon: '📊' },
    { href: '/analytics', label: isFa ? 'داشبورد تحلیلی' : 'Analytical Pulse', icon: '🧭' },
    { href: '/technical', label: isFa ? 'تکنیکال و اسکرینر' : 'Technical Screener', icon: '🔬' },
    { href: '/fundamental', label: isFa ? 'تحلیل بنیادی و کدال' : 'Fundamentals', icon: '📑' },
  ].filter((it) => canSee(it.href, me) || !me);

  const modelItems = [
    { href: '/models/investment', label: isFa ? 'مدل‌های سرمایه‌گذاری' : 'Investment Models', icon: '🧮' },
    { href: '/models/trading', label: isFa ? 'مدل‌های معاملاتی' : 'Trading Models', icon: '⚡' },
    { href: '/risk', label: isFa ? 'آزمون ریسک' : 'Risk Assessment', icon: '🎯' },
    { href: '/portfolio', label: isFa ? 'پرتفوی و واچ‌لیست' : 'Portfolio', icon: '💼' },
    { href: '/career', label: isFa ? 'مسیر شغلی و XP' : 'Career & Paper Trade', icon: '🏆' },
    { href: '/alerts', label: isFa ? 'آلرت‌ها' : 'Alerts', icon: '🔔' },
  ].filter((it) => canSee(it.href, me) || !me);

  const assetItems = [
    { href: '/asset/gold_18k', label: t('navGold'), icon: '🥇' },
    { href: '/asset/usd_irr', label: t('navFx'), icon: '💵' },
    { href: '/asset/tse_index', label: t('navStock'), icon: '📈' },
    { href: '/asset/btc_usd', label: t('navCrypto'), icon: '₿' },
    { href: '/asset/usdt_usd', label: t('navTether'), icon: '💚' },
    { href: '/asset/akhza_bond', label: isFa ? 'اخزا / بدهی' : 'Akhza Bonds', icon: '📜' },
  ].filter((it) => canSee(it.href, me));

  const toolItems = [
    { href: '/settings', label: t('navSettings'), icon: '⚙️', show: canSee('/settings', me) },
    { href: '/admin', label: t('navAdmin'), icon: '👥', show: me?.role === 'admin' },
  ].filter((it) => it.show);

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-mark">📊</div>
        <div>
          <div className="logo-text">{isFa ? 'بازارپالس OS' : 'BazaarPulse OS'}</div>
          <div className="logo-sub">{isFa ? 'سیستم سرمایه‌گذاری ایران' : 'Iranian Investment OS'}</div>
        </div>
      </div>

      <div className="nav-title">{isFa ? 'هسته تحلیلی' : 'Core OS'}</div>
      {coreItems.map((it) => (
        <Link key={it.href} href={it.href} className={'nav-item' + (path === it.href || (it.href !== '/' && path.startsWith(it.href)) ? ' active' : '')}>
          <span className="ico">{it.icon}</span>{it.label}
        </Link>
      ))}

      <div className="nav-sep"></div>
      <div className="nav-title">{isFa ? 'مدل‌سازی و سرمایه‌گذار' : 'Models & Investor'}</div>
      {modelItems.map((it) => (
        <Link key={it.href} href={it.href} className={'nav-item' + (path.startsWith(it.href) ? ' active' : '')}>
          <span className="ico">{it.icon}</span>{it.label}
        </Link>
      ))}

      {assetItems.length > 0 && <div className="nav-sep"></div>}
      {assetItems.length > 0 && <div className="nav-title">{t('navMarkets')}</div>}
      {assetItems.map((it) => (
        <Link key={it.href} href={it.href} className={'nav-item' + (path === it.href ? ' active' : '')}>
          <span className="ico">{it.icon}</span>{it.label}
        </Link>
      ))}

      {toolItems.length > 0 && <div className="nav-sep"></div>}
      {toolItems.length > 0 && <div className="nav-title">{t('navTools')}</div>}
      {toolItems.map((it) => (
        <Link key={it.href} href={it.href} className={'nav-item' + (path === it.href ? ' active' : '')}>
          <span className="ico">{it.icon}</span>{it.label}
        </Link>
      ))}
    </aside>
  );
}