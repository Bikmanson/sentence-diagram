import { Link } from 'react-router-dom';
import { useTranslation } from './i18n/i18n';
import { LanguageSwitcher } from './i18n/LanguageSwitcher';

export function AppHeader({ showBack = false }: { showBack?: boolean }) {
  const { t } = useTranslation();

  return (
    <header className="app-header">
      <div className="app-header-left">
        {showBack && (
          <Link className="back-link" to="/">
            {t('app.backToList')}
          </Link>
        )}
        <h1>{t('app.title')}</h1>
        <span className="app-subtitle">{t('app.subtitle')}</span>
      </div>
      <LanguageSwitcher />
    </header>
  );
}
