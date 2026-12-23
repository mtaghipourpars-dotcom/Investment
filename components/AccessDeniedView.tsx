'use client';

import React, { useEffect, useState } from 'react';
import { ShieldAlert, LogOut, RefreshCw, MailCheck, Globe, AlertCircle } from 'lucide-react';
import { useAuth } from './AuthContext';
import { useLang } from '@/lib/i18n';
import { describeDenialReason } from '@/lib/access-policy';
import type { AuthorizationDenialReason } from '@/lib/access-types';

interface AccessDeniedViewProps {
  reason: AuthorizationDenialReason;
  onGoHome?: () => void;
  showPageBackOnly?: boolean;
}

export default function AccessDeniedView({
  reason,
  onGoHome,
  showPageBackOnly = false,
}: AccessDeniedViewProps) {
  const { firebaseUser, logout, refreshAuthorization, resendVerification } = useAuth();
  const { lang, setLang } = useLang();
  const isFa = lang === 'fa';

  const [resent, setResent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cooldownSec, setCooldownSec] = useState(0);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = window.setTimeout(() => setCooldownSec((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldownSec]);

  const handleResend = async () => {
    if (cooldownSec > 0) return;
    setBusy(true);
    setErrorMsg(null);
    setResent(false);
    try {
      await resendVerification();
      setResent(true);
      setCooldownSec(60);
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/too-many-requests') {
        setCooldownSec(60);
        setErrorMsg(
          isFa
            ? 'درخواست‌های ارسال ایمیل تأیید بیش از حد مجاز بوده است. لطفاً چند دقیقه صبر کنید.'
            : 'Too many verification email requests were sent. Please wait a few minutes and check spam.'
        );
      } else {
        setErrorMsg(
          isFa
            ? `ارسال مجدد ایمیل تأیید ناموفق بود (${code || 'خطای شبکه'}).`
            : `Could not resend verification email (${code || 'network error'}).`
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRefresh = async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      await refreshAuthorization();
    } catch {
      setErrorMsg(
        isFa
          ? 'بررسی مجدد وضعیت دسترسی ناموفق بود. لطفاً دوباره تلاش کنید.'
          : 'Could not re-check access status. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  };

  const card = (
    <div className="uam-card wide">
      <div className="uam-head">
        <div className="uam-brand">
          <div className="uam-badge danger">
            <ShieldAlert size={20} />
          </div>
          <div>
            <div className="uam-title">{isFa ? 'دسترسی محدود شده' : 'Access Restricted'}</div>
            <div className="uam-sub uam-mono">{reason}</div>
          </div>
        </div>
        {!showPageBackOnly && (
          <button type="button" className="uam-btn sm" onClick={() => setLang(isFa ? 'en' : 'fa')}>
            <Globe size={13} />
            {isFa ? 'EN' : 'فارسی'}
          </button>
        )}
      </div>

      <div className="uam-notice" style={{ fontSize: 13, color: '#fff' }}>
        {describeDenialReason(reason, isFa ? 'fa' : 'en')}
      </div>

      {firebaseUser?.email && (
        <div className="uam-sub">
          {isFa ? 'حساب فعلی:' : 'Signed in as:'}{' '}
          <span className="uam-mono" style={{ color: '#fff' }}>{firebaseUser.email}</span>
        </div>
      )}

      {errorMsg && (
        <div className="uam-alert err">
          <AlertCircle size={15} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{errorMsg}</span>
        </div>
      )}

      {resent && (
        <div className="uam-alert ok">
          <MailCheck size={15} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>
            {isFa
              ? 'ایمیل تأیید ارسال شد. پس از کلیک روی لینک داخل ایمیل، دکمه «بررسی مجدد» را بزنید.'
              : 'Verification email sent. Click the link in your inbox, then select Re-check Access.'}
          </span>
        </div>
      )}

      <div className="uam-row-actions">
        {reason === 'EMAIL_NOT_VERIFIED' && (
          <button
            type="button"
            className="uam-btn primary"
            onClick={handleResend}
            disabled={busy || cooldownSec > 0}
          >
            <MailCheck size={14} />
            <span>
              {cooldownSec > 0
                ? isFa ? `ارسال مجدد (${cooldownSec})` : `Resend (${cooldownSec}s)`
                : isFa ? 'ارسال مجدد ایمیل تأیید' : 'Resend verification email'}
            </span>
          </button>
        )}

        <button type="button" className="uam-btn" onClick={handleRefresh} disabled={busy}>
          <RefreshCw size={14} className={busy ? 'uam-spin' : ''} />
          <span>{isFa ? 'بررسی مجدد' : 'Re-check access'}</span>
        </button>

        {showPageBackOnly && onGoHome && (
          <button type="button" className="uam-btn primary" onClick={onGoHome}>
            {isFa ? 'بازگشت به داشبورد' : 'Return to home'}
          </button>
        )}

        {!showPageBackOnly && (
          <button type="button" className="uam-btn danger" onClick={() => void logout()}>
            <LogOut size={14} />
            <span>{isFa ? 'خروج' : 'Sign out'}</span>
          </button>
        )}
      </div>
    </div>
  );

  if (showPageBackOnly) {
    return (
      <div className="content" style={{ display: 'flex', justifyContent: 'center', paddingTop: 48 }}>
        {card}
      </div>
    );
  }
  return <div className="uam-screen">{card}</div>;
}
