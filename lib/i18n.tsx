'use client';
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import type { Lang } from './types';
import { t as dictT, type K } from './dict';

export type { K };

type C = { lang: Lang; setLang: (l: Lang) => void; t: (k: K) => string };
const Ctx = createContext<C>({ lang: 'fa', setLang: () => {}, t: (k) => dictT('fa', k) });

export function LangProvider({ children, initialLang }: { children: ReactNode; initialLang: Lang }) {
  const [lang, setLangState] = useState<Lang>(initialLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
  }, [lang]);

  function setLang(l: Lang) {
    const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';
    document.cookie = 'bp_lang=' + l + '; path=/; max-age=31536000; ' + (isHttps ? 'SameSite=None; Secure; Partitioned' : 'SameSite=Lax');
    setLangState(l);
  }

  const tr = (k: K) => dictT(lang, k);

  return <Ctx.Provider value={{ lang, setLang, t: tr }}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);
