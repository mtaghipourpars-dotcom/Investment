'use client';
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
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    window.location.href = '/login';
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
}