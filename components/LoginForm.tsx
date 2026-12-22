'use client';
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
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ email: email.trim(), password }),
      });
      if (!res.ok) { const d = await res.json(); setError(d.error || t('loginErrWrong')); return; }
      window.location.href = '/';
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
}