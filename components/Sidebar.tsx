'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLang } from '@/lib/i18n';
import { useAuth } from '@/components/AuthContext';
import type { AppPageId } from '@/lib/access-types';

type NavItem = { href: string; pageId: AppPageId; label: string; icon: string };

export default function Sidebar() {
  const path = usePathname() || '/';
  const { t, lang } = useLang();
  const isFa = lang === 'fa';
  const { isPrimaryAdmin, canAccessPage } = useAuth();

  const allCoreItems: NavItem[] = [
    { href: '/', pageId: 'home', label: isFa ? 'انواع سرمایه‌گذاری (۱۳)' : 'Investment Types', icon: '📊' },
    { href: '/analytics', pageId: 'analytics', label: isFa ? 'داشبورد تحلیلی' : 'Analytical Pulse', icon: '🧭' },
    { href: '/technical', pageId: 'technical', label: isFa ? 'تکنیکال و اسکرینر' : 'Technical Screener', icon: '🔬' },
    { href: '/fundamental', pageId: 'fundamental', label: isFa ? 'تحلیل بنیادی و کدال' : 'Fundamentals', icon: '📑' },
  ];
  const coreItems = allCoreItems.filter((it) => canAccessPage(it.pageId));

  const allModelItems: NavItem[] = [
    { href: '/models/investment', pageId: 'models-investment', label: isFa ? 'مدل‌های سرمایه‌گذاری' : 'Investment Models', icon: '🧮' },
    { href: '/models/trading', pageId: 'models-trading', label: isFa ? 'مدل‌های معاملاتی' : 'Trading Models', icon: '⚡' },
    { href: '/risk', pageId: 'risk', label: isFa ? 'آزمون ریسک' : 'Risk Assessment', icon: '🎯' },
    { href: '/portfolio', pageId: 'portfolio', label: isFa ? 'پرتفوی و واچ‌لیست' : 'Portfolio', icon: '💼' },
    { href: '/career', pageId: 'career', label: isFa ? 'مسیر شغلی و XP' : 'Career & Paper Trade', icon: '🏆' },
    { href: '/alerts', pageId: 'alerts', label: isFa ? 'آلرت‌ها' : 'Alerts', icon: '🔔' },
  ];
  const modelItems = allModelItems.filter((it) => canAccessPage(it.pageId));

  const allAssetItems: NavItem[] = [
    { href: '/asset/gold_18k', pageId: 'assets', label: t('navGold'), icon: '🥇' },
    { href: '/asset/usd_irr', pageId: 'assets', label: t('navFx'), icon: '💵' },
    { href: '/asset/tse_index', pageId: 'assets', label: t('navStock'), icon: '📈' },
    { href: '/asset/btc_usd', pageId: 'assets', label: t('navCrypto'), icon: '₿' },
    { href: '/asset/usdt_usd', pageId: 'assets', label: t('navTether'), icon: '💚' },
    { href: '/asset/akhza_bond', pageId: 'assets', label: isFa ? 'اخزا / بدهی' : 'Akhza Bonds', icon: '📜' },
  ];
  const assetItems = allAssetItems.filter((it) => canAccessPage(it.pageId));

  const toolItems = [
    { href: '/settings', label: t('navSettings'), icon: '⚙️', show: canAccessPage('settings') },
    { href: '/admin', label: t('navAdmin'), icon: '👥', show: isPrimaryAdmin },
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

      {coreItems.length > 0 && <div className="nav-title">{isFa ? 'هسته تحلیلی' : 'Core OS'}</div>}
      {coreItems.map((it) => (
        <Link
          key={it.href}
          href={it.href}
          className={'nav-item' + (path === it.href || (it.href !== '/' && path.startsWith(it.href)) ? ' active' : '')}
        >
          <span className="ico">{it.icon}</span>{it.label}
        </Link>
      ))}

      {modelItems.length > 0 && <div className="nav-sep"></div>}
      {modelItems.length > 0 && <div className="nav-title">{isFa ? 'مدل‌سازی و سرمایه‌گذار' : 'Models & Investor'}</div>}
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