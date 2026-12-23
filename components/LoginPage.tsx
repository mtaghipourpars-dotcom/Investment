'use client';

import React, { useState } from 'react';
import { Globe, Lock, Mail, ShieldCheck, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { useAuth } from './AuthContext';
import { useLang } from '@/lib/i18n';

export default function LoginPage() {
  const { loginWithEmail, loginWithGoogle, sendPasswordReset } = useAuth();
  const { lang, setLang } = useLang();
  const isFa = lang === 'fa';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const mapAuthError = (err: any): string => {
    const code = err?.code || '';
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
    ) {
      return isFa
        ? 'ایمیل یا رمز عبور نامعتبر است. اگر حساب شما با Google ایجاد شده یا هنوز رمز عبور ندارد، از گزینه ورود با Google استفاده کنید یا روی «بازیابی / تنظیم رمز عبور» بزنید.'
        : 'Invalid email or password. If this account uses Google Sign-In or has no password set yet, use Google Sign-In below or click "Forgot / Set password?".';
    }
    if (code === 'auth/too-many-requests') {
      return isFa
        ? 'تعداد تلاش‌ها زیاد بوده است. لطفاً کمی بعد دوباره تلاش کنید.'
        : 'Too many failed attempts. Please try again later.';
    }
    if (code === 'auth/operation-not-allowed') {
      return isFa
        ? 'روش ورود با ایمیل/رمز عبور هنوز در کنسول Firebase فعال نشده است. لطفاً از گزینه ورود با Google استفاده کنید یا Email/Password را در Firebase Console فعال نمایید.'
        : 'Email/Password sign-in is not yet enabled in the Firebase Console. Use Google Sign-In below or enable Email/Password under Authentication > Sign-in method.';
    }
    if (code === 'auth/user-disabled') {
      return isFa ? 'این حساب غیرفعال شده است.' : 'This account has been disabled.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return isFa ? 'پنجره ورود بسته شد.' : 'Sign-in window was closed.';
    }
    return isFa
      ? 'خطا در احراز هویت. لطفاً دوباره تلاش کنید.'
      : 'Authentication failed. Please check your credentials and try again.';
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg(isFa ? 'ایمیل و رمز عبور الزامی است.' : 'Email and password are required.');
      return;
    }
    setSubmitting(true);
    try {
      await loginWithEmail(email, password);
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordReset = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim()) {
      setErrorMsg(
        isFa
          ? 'ابتدا نشانی ایمیل خود را وارد کنید تا لینک تنظیم/بازیابی رمز عبور ارسال شود.'
          : 'Enter your email address first to receive a password setup/reset link.'
      );
      return;
    }
    setResetLoading(true);
    try {
      await sendPasswordReset(email);
      setInfoMsg(
        isFa
          ? 'در صورت وجود حساب برای این ایمیل، لینک تنظیم یا بازیابی رمز عبور ارسال شد. صندوق ورودی و Spam خود را بررسی کنید.'
          : 'If an account exists for this email, a password setup/reset link has been sent. Please check your inbox and spam folder.'
      );
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/invalid-email') {
        setErrorMsg(isFa ? 'نشانی ایمیل معتبر نیست.' : 'Please enter a valid email address.');
      } else if (code === 'auth/too-many-requests') {
        setErrorMsg(
          isFa
            ? 'درخواست‌ها زیاد بوده است. چند دقیقه بعد دوباره تلاش کنید.'
            : 'Too many requests. Please try again in a few minutes.'
        );
      } else {
        setErrorMsg(
          isFa
            ? 'ارسال ایمیل بازیابی ناموفق بود. لطفاً دوباره تلاش کنید.'
            : 'Failed to send password reset email. Please try again.'
        );
      }
    } finally {
      setResetLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="uam-screen">
      <div className="uam-card">
        <div className="uam-head">
          <div className="uam-brand">
            <div className="uam-badge">
              <ShieldCheck size={20} />
            </div>
            <div>
              <div className="uam-title">{isFa ? 'ورود به بازارپالس OS' : 'Sign in to BazaarPulse OS'}</div>
              <div className="uam-sub">
                {isFa ? 'کنترل دسترسی مبتنی بر نقش و زمان‌بندی' : 'Role-based & schedule-controlled access'}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="uam-btn sm"
            onClick={() => setLang(isFa ? 'en' : 'fa')}
          >
            <Globe size={13} />
            {isFa ? 'EN' : 'فارسی'}
          </button>
        </div>

        <div className="uam-notice">
          {isFa
            ? 'دسترسی فقط برای حساب‌های مجاز و ایجادشده توسط مدیر اصلی فعال است. ثبت‌نام عمومی غیرفعال است.'
            : 'Access is restricted to accounts provisioned by the Primary Admin. Public registration is disabled.'}
        </div>

        {errorMsg && (
          <div className="uam-alert err">
            <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{errorMsg}</span>
          </div>
        )}

        {infoMsg && (
          <div className="uam-alert ok">
            <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{infoMsg}</span>
          </div>
        )}

        <form className="uam-form" onSubmit={handleEmailSubmit}>
          <div className="uam-field">
            <label className="uam-label" htmlFor="uam-email">
              <span>{isFa ? 'نشانی ایمیل' : 'Email address'}</span>
            </label>
            <div className="uam-input-wrap">
              <span className="uam-input-ico"><Mail size={14} /></span>
              <input
                id="uam-email"
                type="email"
                autoComplete="email"
                dir="ltr"
                className="uam-input has-ico"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                disabled={submitting || googleLoading || resetLoading}
              />
            </div>
          </div>

          <div className="uam-field">
            <div className="uam-label">
              <label htmlFor="uam-password">{isFa ? 'رمز عبور' : 'Password'}</label>
              <button
                type="button"
                className="uam-link"
                onClick={handlePasswordReset}
                disabled={resetLoading || submitting || googleLoading}
              >
                {resetLoading
                  ? isFa ? 'در حال ارسال...' : 'Sending...'
                  : isFa ? 'فراموشی / تنظیم رمز عبور؟' : 'Forgot / Set password?'}
              </button>
            </div>
            <div className="uam-input-wrap">
              <span className="uam-input-ico"><Lock size={14} /></span>
              <input
                id="uam-password"
                type="password"
                autoComplete="current-password"
                dir="ltr"
                className="uam-input has-ico"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                disabled={submitting || googleLoading || resetLoading}
              />
            </div>
          </div>

          <button
            type="submit"
            className="uam-btn primary full"
            disabled={submitting || googleLoading || resetLoading}
          >
            {submitting && <Loader2 size={15} className="uam-spin" />}
            <span>{isFa ? 'ورود با ایمیل و رمز عبور' : 'Sign in with Email'}</span>
          </button>
        </form>

        <div className="uam-sep">{isFa ? 'یا' : 'or'}</div>

        <button
          type="button"
          className="uam-btn full"
          onClick={handleGoogleSignIn}
          disabled={submitting || googleLoading || resetLoading}
        >
          {googleLoading && <Loader2 size={15} className="uam-spin" />}
          <span>{isFa ? 'ادامه با حساب Google' : 'Continue with Google'}</span>
        </button>
      </div>
    </div>
  );
}
