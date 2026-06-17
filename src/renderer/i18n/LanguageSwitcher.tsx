import { useTranslation, type Lang } from './i18n';

const LANGS: Lang[] = ['uk', 'ru', 'en'];

export function LanguageSwitcher() {
  const { lang, setLang, t } = useTranslation();

  return (
    <div className="lang-switcher">
      {LANGS.map((code) => (
        <button
          key={code}
          type="button"
          className={code === lang ? 'lang-btn active' : 'lang-btn'}
          onClick={() => setLang(code)}
        >
          {t(`lang.${code}`)}
        </button>
      ))}
    </div>
  );
}
