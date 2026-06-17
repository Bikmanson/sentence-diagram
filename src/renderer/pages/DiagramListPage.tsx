import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppHeader } from '../AppHeader';
import { useTranslation } from '../i18n/i18n';
import { useDocumentsStore } from '../documents/useDocumentsStore';
import { diagramTitle } from '../documents/title';
import { relativeTime } from '../history/relativeTime';

export function DiagramListPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const docs = useDocumentsStore((s) => s.docs);
  const loaded = useDocumentsStore((s) => s.loaded);
  const loadAll = useDocumentsStore((s) => s.loadAll);
  const create = useDocumentsStore((s) => s.create);
  const remove = useDocumentsStore((s) => s.remove);

  const [query, setQuery] = useState('');

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return docs;
    return docs.filter((doc) => {
      const text = (doc.currentText || doc.originalText || '').toLowerCase();
      return text.includes(q);
    });
  }, [docs, query]);

  async function handleCreate() {
    const id = await create();
    navigate(`/diagram/${id}`);
  }

  async function handleDelete(id: string) {
    if (!window.confirm(t('list.deleteConfirm'))) return;
    await remove(id);
  }

  return (
    <div className="app">
      <AppHeader />
      <div className="list-page">
        <div className="list-toolbar">
          <input
            className="list-search"
            type="search"
            placeholder={t('list.searchPlaceholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="button" className="primary-btn" onClick={handleCreate}>
            {t('list.createNew')}
          </button>
        </div>

        {loaded && docs.length === 0 && (
          <div className="list-empty">{t('list.empty')}</div>
        )}
        {loaded && docs.length > 0 && filtered.length === 0 && (
          <div className="list-empty">{t('list.noResults')}</div>
        )}

        <ul className="diagram-list">
          {filtered.map((doc) => (
            <li key={doc.id} className="diagram-row">
              <button
                type="button"
                className="diagram-open"
                onClick={() => navigate(`/diagram/${doc.id}`)}
              >
                <span className="diagram-row-title">
                  {diagramTitle(doc) || t('list.untitled')}
                </span>
                <span className="diagram-row-time">
                  {t('list.updated')} {relativeTime(doc.updatedAt)}
                </span>
              </button>
              <button
                type="button"
                className="icon-btn"
                title={t('list.delete')}
                onClick={() => handleDelete(doc.id)}
              >
                🗑
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
