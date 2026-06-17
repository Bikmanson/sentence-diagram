import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import uk from './translations/uk.json';
import ru from './translations/ru.json';
import en from './translations/en.json';

export type Lang = 'uk' | 'ru' | 'en';

const dictionaries: Record<Lang, Record<string, string>> = { uk, ru, en };

const LANG_STORAGE_KEY = 'sentence-diagram:lang';
const DEFAULT_LANG: Lang = 'uk';

function isLang(value: string | null): value is Lang {
  return value === 'uk' || value === 'ru' || value === 'en';
}

function loadStoredLang(): Lang {
  try {
    const raw = window.localStorage.getItem(LANG_STORAGE_KEY);
    return isLang(raw) ? raw : DEFAULT_LANG;
  } catch {
    return DEFAULT_LANG;
  }
}

interface I18nContextValue {
  lang: Lang;
  setLang(lang: Lang): void;
  t(key: string, vars?: Record<string, string>): string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function interpolate(template: string, vars?: Record<string, string>): string {
  if (!vars) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (match, name) =>
    name in vars ? vars[name] : match
  );
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(loadStoredLang);

  const value = useMemo<I18nContextValue>(() => {
    const dict = dictionaries[lang];
    return {
      lang,
      setLang(next: Lang) {
        setLangState(next);
        try {
          window.localStorage.setItem(LANG_STORAGE_KEY, next);
        } catch {
          /* storage unavailable — language choice just won't persist */
        }
      },
      t(key, vars) {
        const template = dict[key] ?? key;
        return interpolate(template, vars);
      }
    };
  }, [lang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useTranslation(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useTranslation must be used within a LanguageProvider');
  return ctx;
}
