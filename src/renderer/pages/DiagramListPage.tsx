import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppHeader } from '../AppHeader';
import { useTranslation } from '../i18n/i18n';
import { useDocumentsStore } from '../documents/useDocumentsStore';
import { diagramTitle } from '../documents/title';
import { relativeTime } from '../history/relativeTime';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { HighlightedText } from '../components/HighlightedText';

export function DiagramListPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const docs = useDocumentsStore((s) => s.docs);
  const loaded = useDocumentsStore((s) => s.loaded);
  const loadAll = useDocumentsStore((s) => s.loadAll);
  const create = useDocumentsStore((s) => s.create);
  const remove = useDocumentsStore((s) => s.remove);
  const rename = useDocumentsStore((s) => s.rename);

  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return docs;
    return docs.filter((doc) => {
      const haystack = (
        (doc.name || '') +
        ' ' +
        (doc.currentText || doc.originalText || '')
      ).toLowerCase();
      return haystack.includes(q);
    });
  }, [docs, query]);

  async function handleCreate() {
    const id = await create();
    navigate(`/diagram/${id}`);
  }

  function startRename(id: string, current: string) {
    setEditingId(id);
    setDraft(current);
  }

  async function commitRename(id: string) {
    await rename(id, draft);
    setEditingId(null);
  }

  async function confirmDelete() {
    if (pendingDeleteId) await remove(pendingDeleteId);
    setPendingDeleteId(null);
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
          {filtered.map((doc) => {
            const title = diagramTitle(doc) || t('list.untitled');
            return (
              <li key={doc.id} className="diagram-row">
                {editingId === doc.id ? (
                  <input
                    className="list-rename"
                    autoFocus
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onBlur={() => commitRename(doc.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void commitRename(doc.id);
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                  />
                ) : (
                  <button
                    type="button"
                    className="diagram-open"
                    onClick={() => navigate(`/diagram/${doc.id}`)}
                  >
                    <span className="diagram-row-title">
                      <HighlightedText text={title} query={query} />
                    </span>
                    <span className="diagram-row-time">
                      {t('list.updated')} {relativeTime(doc.updatedAt)}
                    </span>
                  </button>
                )}
                <div className="diagram-actions">
                  <button
                    type="button"
                    className="icon-btn"
                    title={t('list.rename')}
                    onClick={() => startRename(doc.id, doc.name || title)}
                  >
                    ✎
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    title={t('list.delete')}
                    onClick={() => setPendingDeleteId(doc.id)}
                  >
                    🗑
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <ConfirmDialog
        open={pendingDeleteId !== null}
        title={t('list.deleteTitle')}
        message={t('list.deleteConfirm')}
        confirmLabel={t('list.deleteConfirmBtn')}
        cancelLabel={t('list.deleteCancelBtn')}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDeleteId(null)}
      />
    </div>
  );
}
