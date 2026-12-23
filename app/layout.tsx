import './globals.css';
import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/500.css';
import '@fontsource/vazirmatn/700.css';
import '@fontsource/vazirmatn/800.css';
import '@fontsource/vazirmatn/900.css';
import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { LangProvider } from '@/lib/i18n';
import { AuthProvider } from '@/components/AuthContext';
import AuthGate from '@/components/AuthGate';
import type { Lang } from '@/lib/types';

export const metadata: Metadata = {
  title: 'BazaarPulse — Iranian Investment OS',
  description: 'Multi-asset Iranian investment, technical, fundamental, risk assessment, and portfolio modeling dashboard.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const langCookie = cookies().get('bp_lang')?.value;
  const lang: Lang = langCookie === 'en' ? 'en' : 'fa';
  const dir = lang === 'fa' ? 'rtl' : 'ltr';

  return (
    <html lang={lang} dir={dir}>
      <body>
        <LangProvider initialLang={lang}>
          <AuthProvider>
            <AuthGate>{children}</AuthGate>
          </AuthProvider>
        </LangProvider>
      </body>
    </html>
  );
}