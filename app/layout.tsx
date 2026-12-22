import './globals.css';
import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/500.css';
import '@fontsource/vazirmatn/700.css';
import '@fontsource/vazirmatn/800.css';
import '@fontsource/vazirmatn/900.css';
import type { Metadata } from 'next';
import { headers, cookies } from 'next/headers';
import { LangProvider } from '@/lib/i18n';
import Sidebar from '@/components/Sidebar';
import Topbar from '@/components/Topbar';
import type { Lang } from '@/lib/types';

export const metadata: Metadata = { title: 'BazaarPulse' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const pathname = headers().get('x-pathname') || '';
  const isLogin = pathname === '/login';
  const langCookie = cookies().get('bp_lang')?.value;
  const lang: Lang = langCookie === 'en' ? 'en' : 'fa';
  const dir = lang === 'fa' ? 'rtl' : 'ltr';

  if (isLogin) {
    return (
      <html lang={lang} dir={dir}>
        <body><LangProvider initialLang={lang}>{children}</LangProvider></body>
      </html>
    );
  }
  return (
    <html lang={lang} dir={dir}>
      <body>
        <LangProvider initialLang={lang}>
          <div className="app-layout">
            <Sidebar />
            <div className="main-content">
              <Topbar />
              {children}
            </div>
          </div>
        </LangProvider>
      </body>
    </html>
  );
}