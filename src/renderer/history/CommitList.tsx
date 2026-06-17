import { useState } from 'react';
import { useHistoryStore } from './useHistoryStore';
import { relativeTime } from './relativeTime';

export function CommitList() {
  const commits = useHistoryStore((s) => s.commits);
  const loadCommit = useHistoryStore((s) => s.loadCommit);
  const renameCommit = useHistoryStore((s) => s.renameCommit);
  const deleteCommit = useHistoryStore((s) => s.deleteCommit);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');

  if (commits.length === 0) {
    return <div className="commit-empty">No commits yet.</div>;
  }

  function commitEdit(id: string) {
    renameCommit(id, draft);
    setEditingId(null);
  }

  return (
    <ul className="commit-list">
      {commits.map((c) => (
        <li key={c.id} className="commit-row">
          {editingId === c.id ? (
            <input
              className="commit-rename"
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={() => commitEdit(c.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitEdit(c.id);
                if (e.key === 'Escape') setEditingId(null);
              }}
            />
          ) : (
            <button
              type="button"
              className="commit-load"
              title="Load this commit into the editor"
              onClick={() => loadCommit(c.id)}
            >
              <span className="commit-label">{c.label}</span>
              <span className="commit-time">{relativeTime(c.createdAt)}</span>
            </button>
          )}
          <div className="commit-actions">
            <button
              type="button"
              className="icon-btn"
              title="Rename label"
              onClick={() => {
                setEditingId(c.id);
                setDraft(c.label);
              }}
            >
              ✎
            </button>
            <button
              type="button"
              className="icon-btn"
              title="Delete commit"
              onClick={() => deleteCommit(c.id)}
            >
              🗑
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
