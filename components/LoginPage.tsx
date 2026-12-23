'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  Loader2,
  Lock,
  Mail,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import { useLang } from '@/lib/i18n';

const GoogleMark: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
    />
  </svg>
);

const ArchMark: React.FC = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M4 19V11.5C4 7.08172 7.58172 3.5 12 3.5C16.4183 3.5 20 7.08172 20 11.5V19"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path
      d="M7.5 19V12.2C7.5 9.60426 9.51472 7.5 12 7.5C14.4853 7.5 16.5 9.60426 16.5 12.2V19"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      opacity="0.7"
    />
    <path d="M3 19H21" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export default function LoginPage() {
  const { loginWithEmail, loginWithGoogle, sendPasswordReset } = useAuth();
  const { lang, setLang } = useLang();
  const isFa = lang === 'fa';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (isFa) {
      if (hour >= 5 && hour < 12) return 'صبح بخیر';
      if (hour >= 12 && hour < 17) return 'روز بخیر';
      if (hour >= 17 && hour < 21) return 'عصر بخیر';
      return 'شب بخیر';
    }
    if (hour >= 5 && hour < 12) return 'Good morning';
    if (hour >= 12 && hour < 17) return 'Good afternoon';
    if (hour >= 17 && hour < 21) return 'Good evening';
    return 'Welcome back';
  }, [isFa]);

  const mapAuthError = (err: any): string => {
    const code = err?.code || '';
    if (
      code === 'auth/invalid-credential' ||
      code === 'auth/wrong-password' ||
      code === 'auth/user-not-found'
    ) {
      return isFa
        ? 'ایمیل یا رمز عبور با اطلاعات ثبت‌شده مطابقت نداشت. اگر با Google وارد می‌شوید یا هنوز رمزی نساخته‌اید، از دکمه Google یا لینک تنظیم رمز عبور استفاده کنید.'
        : 'That email or password didn’t match our records. If you sign in with Google or haven’t set a password yet, use Google below or choose "Set or reset password".';
    }
    if (code === 'auth/too-many-requests') {
      return isFa
        ? 'تعداد تلاش‌ها کمی زیاد شده است. لطفاً چند دقیقه صبر کنید و دوباره امتحان کنید.'
        : 'Too many attempts in a short time. Please pause for a few minutes and try again.';
    }
    if (code === 'auth/operation-not-allowed') {
      return isFa
        ? 'ورود با ایمیل و رمز عبور هنوز فعال نشده است. لطفاً فعلاً با حساب Google وارد شوید یا به مدیر سامانه اطلاع دهید تا آن را در تنظیمات ورود فعال کند.'
        : 'Email and password sign-in isn’t turned on yet. Please use Google below or ask your administrator to enable Email/Password in Authentication settings.';
    }
    if (code === 'auth/user-disabled') {
      return isFa
        ? 'این حساب در حال حاضر غیرفعال است. برای راهنمایی با مدیر سامانه تماس بگیرید.'
        : 'This account is currently paused. Please reach out to your workspace administrator for help.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return isFa
        ? 'پنجره ورود قبل از پایان کار بسته شد. هر زمان آماده بودید دوباره تلاش کنید.'
        : 'The sign-in window closed before finishing. Whenever you’re ready, feel free to try again.';
    }
    return isFa
      ? 'متأسفانه نتوانستیم شما را وارد کنیم. لطفاً اطلاعات را بررسی کنید و دوباره تلاش کنید.'
      : 'We couldn’t sign you in just now. Please double-check your details and try again.';
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg(
        isFa
          ? 'لطفاً نشانی ایمیل و رمز عبور خود را وارد کنید.'
          : 'Please enter both your email address and password.'
      );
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
          ? 'ابتدا ایمیل خود را وارد کنید تا لینک تنظیم یا بازیابی رمز عبور را برایتان بفرستیم.'
          : 'Enter your email address first so we know where to send your password link.'
      );
      return;
    }
    setResetLoading(true);
    try {
      await sendPasswordReset(email);
      setInfoMsg(
        isFa
          ? 'اگر حسابی با ایمیل و رمز عبور برای این نشانی وجود داشته باشد، یک لینک تنظیم یا بازیابی ارسال شده است. لطفاً صندوق ورودی و پوشه Spam را بررسی کنید.'
          : 'If an email and password account exists for this address, we’ve sent a link. Check your inbox and spam folder in a moment.'
      );
    } catch (err: any) {
      const code = err?.code || '';
      if (code === 'auth/invalid-email') {
        setErrorMsg(
          isFa
            ? 'نشانی ایمیل واردشده درست به نظر نمی‌رسد. لطفاً دوباره بررسی کنید.'
            : 'That doesn’t look like a valid email address. Please check for typos.'
        );
      } else if (code === 'auth/operation-not-allowed' || code === 'auth/too-many-requests') {
        setErrorMsg(mapAuthError(err));
      } else {
        setInfoMsg(
          isFa
            ? 'اگر حسابی با ایمیل و رمز عبور برای این نشانی وجود داشته باشد، یک لینک تنظیم یا بازیابی ارسال شده است.'
            : 'If an email and password account exists for this address, we’ve sent a link.'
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

  const isBusy = submitting || googleLoading || resetLoading;
  const SubmitArrow = isFa ? ArrowLeft : ArrowRight;

  return (
    <div dir={isFa ? 'rtl' : 'ltr'} className={`bp-login-page${isFa ? '' : ' bp-login-sans-en'}`}>
      <header className="bp-login-header">
        <div className="bp-login-brand">
          <div className="bp-login-brand-mark">
            <ArchMark />
          </div>
          <span className="bp-login-brand-name">
            {isFa ? 'بازارپالس OS' : 'BazaarPulse OS'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setLang(isFa ? 'en' : 'fa')}
          className="bp-login-lang-btn"
        >
          <Globe size={14} className="bp-login-lang-ico" />
          <span>{isFa ? 'English' : 'فارسی'}</span>
        </button>
      </header>

      <main className="bp-login-main">
        <div className="bp-login-content bp-login-reveal">
          <div className="bp-login-intro">
            <p className="bp-login-greeting">
              {isFa ? `${greeting}، خوش آمدید` : `${greeting} — welcome back`}
            </p>
            <h2 className={`bp-login-title${isFa ? ' fa' : ' en'}`}>
              {isFa ? 'ورود به فضای کاری' : 'Sign in to continue'}
            </h2>
            <p className="bp-login-subtitle">
              {isFa
                ? 'با ایمیل کاری و رمز عبور وارد شوید یا با حساب Google خود ادامه دهید.'
                : 'Use your work email and password, or step right in with Google.'}
            </p>
          </div>

          {errorMsg && (
            <div role="alert" className="bp-login-alert err">
              <AlertCircle size={16} className="bp-login-alert-ico" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div role="status" aria-live="polite" className="bp-login-alert ok">
              <CheckCircle2 size={16} className="bp-login-alert-ico" />
              <span>{infoMsg}</span>
            </div>
          )}

          <form onSubmit={handleEmailSubmit} className="bp-login-form" noValidate>
            <div className="bp-login-field">
              <label htmlFor="login-email" className="bp-login-label">
                {isFa ? 'ایمیل کاری' : 'Work email'}
              </label>
              <div className="bp-login-input-wrap">
                <Mail size={18} className="bp-login-input-ico" aria-hidden="true" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="bp-login-input"
                />
              </div>
            </div>

            <div className="bp-login-field">
              <div className="bp-login-label-row">
                <label htmlFor="login-password" className="bp-login-label">
                  {isFa ? 'رمز عبور' : 'Password'}
                </label>
                <button
                  type="button"
                  onClick={() => void handlePasswordReset()}
                  disabled={isBusy}
                  className="bp-login-reset-btn"
                >
                  {resetLoading
                    ? isFa ? 'در حال ارسال لینک...' : 'Sending link...'
                    : isFa ? 'تنظیم یا بازیابی رمز؟' : 'Set or reset password?'}
                </button>
              </div>
              <div className="bp-login-input-wrap">
                <Lock size={18} className="bp-login-input-ico" aria-hidden="true" />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isFa ? 'رمز عبور خود را وارد کنید' : 'Enter your password'}
                  className="bp-login-input has-toggle"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={
                    showPassword
                      ? isFa ? 'مخفی کردن رمز عبور' : 'Hide password'
                      : isFa ? 'نمایش رمز عبور' : 'Show password'
                  }
                  className="bp-login-eye-btn"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={isBusy} className="bp-login-submit">
              {submitting ? (
                <Loader2 size={16} className="uam-spin" />
              ) : (
                <>
                  <span>{isFa ? 'ورود به محیط کار' : 'Sign in'}</span>
                  <SubmitArrow size={16} className={`bp-login-arrow${isFa ? ' fa' : ''}`} />
                </>
              )}
            </button>
          </form>

          <div className="bp-login-divider" aria-hidden="true">
            <span className="bp-login-divider-line" />
            <span className="bp-login-divider-text">{isFa ? 'یا ادامه با' : 'or'}</span>
            <span className="bp-login-divider-line" />
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isBusy}
            className="bp-login-google"
          >
            {googleLoading ? (
              <Loader2 size={16} className="uam-spin" style={{ color: '#22d3ee' }} />
            ) : (
              <GoogleMark />
            )}
            <span>{isFa ? 'ادامه با حساب Google' : 'Continue with Google'}</span>
          </button>
        </div>
      </main>
    </div>
  );
}
