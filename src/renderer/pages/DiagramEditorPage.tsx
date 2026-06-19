import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type Konva from 'konva';
import { AppHeader } from '../AppHeader';
import { useTranslation } from '../i18n/i18n';
import { useHistoryStore } from '../history/useHistoryStore';
import { CommitList } from '../history/CommitList';
import { TextEditor, type EditorApi } from '../editor/TextEditor';
import { Toolbar } from '../editor/Toolbar';
import { DiagramCanvas } from '../render/DiagramCanvas';
import { parse } from '../parser/buildTree';
import { layoutTree } from '../layout/layoutEngine';
import { exportJson } from '../export/exportJson';
import { exportJpg } from '../export/exportJpg';
import { documentsRepo } from '../documents/documentsRepo';

const AUTOSAVE_DEBOUNCE_MS = 500;

export function DiagramEditorPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const editorRef = useRef<EditorApi>(null);
  const stageRef = useRef<Konva.Stage>(null);

  const currentText = useHistoryStore((s) => s.currentText);
  const undo = useHistoryStore((s) => s.undo);
  const redo = useHistoryStore((s) => s.redo);
  const addCommit = useHistoryStore((s) => s.addCommit);
  const hydrate = useHistoryStore((s) => s.hydrate);
  const canUndo = useHistoryStore((s) => s.undoStack.length > 0);
  const canRedo = useHistoryStore((s) => s.redoStack.length > 0);
  const commits = useHistoryStore((s) => s.commits);

  const [hydrated, setHydrated] = useState(false);
  const [committing, setCommitting] = useState(false);
  const [commitLabel, setCommitLabel] = useState('');
  const [exportOpen, setExportOpen] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [caretPos, setCaretPos] = useState<number | null>(null);

  const parseResult = useMemo(() => parse(currentText), [currentText]);
  const layout = useMemo(() => layoutTree(parseResult.tree), [parseResult]);

  // Load the requested diagram whenever the route id changes.
  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setHydrated(false);
    (async () => {
      const doc = await documentsRepo.get(id);
      if (cancelled) return;
      if (doc) {
        hydrate(doc);
      } else {
        navigate('/');
        return;
      }
      setHydrated(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [id, hydrate, navigate]);

  // Debounced autosave of the full document after any change.
  useEffect(() => {
    if (!hydrated) return;
    const timer = setTimeout(() => {
      const doc = useHistoryStore.getState().toDocument();
      void documentsRepo.save(doc);
    }, AUTOSAVE_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [hydrated, currentText, commits]);

  // Global undo/redo hotkeys (skip plain text inputs so they keep native undo).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && target.tagName === 'INPUT') return;
      const mod = e.metaKey || e.ctrlKey;
      if (mod && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && (e.key === 'y' || e.key === 'Y')) {
        e.preventDefault();
        redo();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo]);

  function flashStatus(msg: string) {
    setStatus(msg);
    window.setTimeout(() => setStatus(null), 2600);
  }

  function toggleCommitting() {
    setCommitting((open) => {
      const next = !open;
      // Prefill the suggested default so the user sees/can edit "Version N".
      if (next) setCommitLabel(`Version ${commits.length + 1}`);
      return next;
    });
  }

  function confirmCommit() {
    addCommit(commitLabel);
    setCommitLabel('');
    setCommitting(false);
  }

  async function handleExportJson() {
    setExportOpen(false);
    try {
      await exportJson(useHistoryStore.getState().toDocument());
      flashStatus(t('status.exportedJson'));
    } catch (err) {
      flashStatus(t('status.exportFailed', { error: String(err) }));
    }
  }

  async function handleExportJpg() {
    setExportOpen(false);
    if (!stageRef.current) return;
    try {
      await exportJpg(stageRef.current, { width: layout.width, height: layout.height });
      flashStatus(t('status.exportedJpg'));
    } catch (err) {
      flashStatus(t('status.exportFailed', { error: String(err) }));
    }
  }

  return (
    <div className="app">
      <AppHeader showBack />

      <div className="app-body">
        <section className="left-panel">
          <Toolbar editorRef={editorRef} />

          <div className="editor-wrap">
            <TextEditor
              ref={editorRef}
              invalid={!parseResult.isValid}
              onCaretChange={setCaretPos}
            />
            {!parseResult.isValid && (
              <div className="parse-warning" title={parseResult.error}>
                {t('editor.parseError', { message: parseResult.error ?? '' })}
              </div>
            )}
          </div>

          <div className="history-panel">
            <div className="history-buttons">
              <button
                type="button"
                className="icon-arrow-btn"
                onClick={undo}
                disabled={!canUndo}
                title={t('editor.undo')}
                aria-label={t('editor.undo')}
              >
                ↶
              </button>
              <button
                type="button"
                className="icon-arrow-btn"
                onClick={redo}
                disabled={!canRedo}
                title={t('editor.redo')}
                aria-label={t('editor.redo')}
              >
                ↷
              </button>
              <button type="button" onClick={toggleCommitting}>
                {t('editor.commit')}
              </button>
              <div className="export-menu">
                <button type="button" onClick={() => setExportOpen((v) => !v)}>
                  {t('editor.export')}
                </button>
                {exportOpen && (
                  <div className="export-dropdown">
                    <button type="button" onClick={handleExportJson}>
                      {t('editor.exportJson')}
                    </button>
                    <button type="button" onClick={handleExportJpg}>
                      {t('editor.exportJpg')}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {committing && (
              <div className="commit-prompt">
                <input
                  autoFocus
                  placeholder={t('editor.commitLabelPlaceholder')}
                  value={commitLabel}
                  onChange={(e) => setCommitLabel(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') confirmCommit();
                    if (e.key === 'Escape') setCommitting(false);
                  }}
                />
                <button
                  type="button"
                  className="commit-save"
                  onClick={confirmCommit}
                >
                  {t('editor.commitSave')}
                </button>
                <button
                  type="button"
                  className="commit-cancel"
                  onClick={() => setCommitting(false)}
                >
                  {t('editor.commitCancel')}
                </button>
              </div>
            )}

            <CommitList />
          </div>

          {status && <div className="status-toast">{status}</div>}
        </section>

        <section className="right-panel">
          <DiagramCanvas text={currentText} stageRef={stageRef} caretPos={caretPos} />
        </section>
      </div>
    </div>
  );
}
