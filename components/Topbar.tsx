'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useLang } from '@/lib/i18n';
import { useAuth } from '@/components/AuthContext';

export default function Topbar() {
  const [date, setDate] = useState('');
  const router = useRouter();
  const { lang, setLang, t } = useLang();
  const { firebaseUser, userRecord, isPrimaryAdmin, logout } = useAuth();

  useEffect(() => {
    try {
      setDate(
        new Intl.DateTimeFormat(lang === 'fa' ? 'fa-IR-u-ca-persian' : 'en-GB', {
          dateStyle: 'medium',
        }).format(new Date())
      );
    } catch {
      setDate('');
    }
  }, [lang]);

  async function handleLogout() {
    await logout();
  }

  function toggleLang() {
    setLang(lang === 'fa' ? 'en' : 'fa');
    router.refresh();
  }

  const displayName = userRecord?.displayName || firebaseUser?.displayName || firebaseUser?.email || '';

  return (
    <div className="topbar">
      <div className="topbar-left">
        <div style={{ fontSize: '13px', fontWeight: 700, color: '#fff' }}>{t('appName')}</div>
      </div>
      <div className="topbar-right">
        <span className="topbar-date">{date}</span>
        {displayName && (
          <span className="topbar-user">
            {t('welcome')} <b>{displayName}</b>
            {isPrimaryAdmin && <span className="uam-tag acc" style={{ marginInlineStart: 6 }}>Admin</span>}
          </span>
        )}
        <button className="lang-btn" onClick={toggleLang}>{t('langBtn')}</button>
        <button className="topbar-btn" onClick={() => void handleLogout()}>{t('logout')}</button>
      </div>
    </div>
  );
}