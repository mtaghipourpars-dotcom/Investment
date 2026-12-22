'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLang } from '@/lib/i18n';

function canSee(page:string, user:any) {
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
  const { t } = useLang();
  const [me, setMe] = useState<any>(null);

  useEffect(() => {
    fetch('/api/auth/me').then(r => r.ok ? r.json() : null).then(d => setMe(d?.user || null)).catch(() => {});
  }, [path]);

  const marketItems = [
    { href:'/', label:t('navDashboard'), icon:'📊' },
    { href:'/asset/gold_18k', label:t('navGold'), icon:'🥇' },
    { href:'/asset/usd_irr', label:t('navFx'), icon:'💵' },
    { href:'/asset/tse_index', label:t('navStock'), icon:'📈' },
    { href:'/asset/btc_usd', label:t('navCrypto'), icon:'₿' },
    { href:'/asset/usdt_usd', label:t('navTether'), icon:'💚' },
  ].filter(it => canSee(it.href, me));

  const toolItems = [
    { href:'/settings', label:t('navSettings'), icon:'⚙️', show: canSee('/settings', me) },
    { href:'/admin', label:t('navAdmin'), icon:'👥', show: me?.role === 'admin' },
  ].filter(it => it.show);

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-mark">📊</div>
        <div>
          <div className="logo-text">{t('appName')}</div>
          <div className="logo-sub">{t('tagline')}</div>
        </div>
      </div>
      {marketItems.length > 0 && <div className="nav-title">{t('navMarkets')}</div>}
      {marketItems.map(it => (
        <Link key={it.href} href={it.href} className={'nav-item' + (path === it.href ? ' active' : '')}>
          <span className="ico">{it.icon}</span>{it.label}
        </Link>
      ))}
      {toolItems.length > 0 && <div className="nav-sep"></div>}
      {toolItems.length > 0 && <div className="nav-title">{t('navTools')}</div>}
      {toolItems.map(it => (
        <Link key={it.href} href={it.href} className={'nav-item' + (path === it.href ? ' active' : '')}>
          <span className="ico">{it.icon}</span>{it.label}
        </Link>
      ))}
    </aside>
  );
}