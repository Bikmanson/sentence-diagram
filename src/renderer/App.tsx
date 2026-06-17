import { useEffect, useMemo, useRef, useState } from 'react';
import type Konva from 'konva';
import type { DiagramDocument } from '../shared/documentSchema';
import { useHistoryStore } from './history/useHistoryStore';
import { CommitList } from './history/CommitList';
import { TextEditor, type EditorApi } from './editor/TextEditor';
import { Toolbar } from './editor/Toolbar';
import { DiagramCanvas } from './render/DiagramCanvas';
import { parse } from './parser/buildTree';
import { exportJson } from './export/exportJson';
import { exportJpg } from './export/exportJpg';

const AUTOSAVE_DEBOUNCE_MS = 500;
const LOCAL_STORAGE_KEY = 'sentence-diagram:autosave';

/** Browser fallback persistence used when the Electron bridge is absent. */
function loadFromLocalStorage(): DiagramDocument | null {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as DiagramDocument) : null;
  } catch {
    return null;
  }
}
function saveToLocalStorage(doc: DiagramDocument): void {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(doc));
  } catch {
    /* storage full / unavailable — ignore */
  }
}

export function App() {
  const editorRef = useRef<EditorApi>(null);
  const stageRef = useRef<Konva.Stage>(null);

  const currentText = useHistoryStore((s) => s.currentText);
  const undo = useHistoryStore((s) => s.undo);
  const redo = useHistoryStore((s) => s.redo);
  const reset = useHistoryStore((s) => s.reset);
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

  const parseResult = useMemo(() => parse(currentText), [currentText]);

  // Load the autosaved document on launch. Uses Electron when available, else
  // falls back to localStorage so the browser-only preview persists too.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const doc = window.electronApi
          ? await window.electronApi.loadDocument()
          : loadFromLocalStorage();
        if (!cancelled && doc) hydrate(doc);
      } catch {
        /* start fresh on any load error */
      } finally {
        if (!cancelled) setHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hydrate]);

  // Debounced autosave of the full document after any change.
  useEffect(() => {
    if (!hydrated) return;
    const timer = setTimeout(() => {
      const doc = useHistoryStore.getState().toDocument();
      if (window.electronApi) {
        void window.electronApi.saveDocument(doc);
      } else {
        saveToLocalStorage(doc);
      }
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

  function confirmCommit() {
    addCommit(commitLabel);
    setCommitLabel('');
    setCommitting(false);
  }

  async function handleExportJson() {
    setExportOpen(false);
    try {
      await exportJson(useHistoryStore.getState().toDocument());
      flashStatus('Exported JSON.');
    } catch (err) {
      flashStatus(`Export failed: ${String(err)}`);
    }
  }

  async function handleExportJpg() {
    setExportOpen(false);
    if (!stageRef.current) return;
    try {
      await exportJpg(stageRef.current);
      flashStatus('Exported JPG.');
    } catch (err) {
      flashStatus(`Export failed: ${String(err)}`);
    }
  }

  async function handleOpenFile() {
    setExportOpen(false);
    try {
      const doc = await window.electronApi?.openDocumentFile();
      if (doc) {
        hydrate(doc);
        flashStatus('Document opened.');
      }
    } catch (err) {
      flashStatus(`Open failed: ${String(err)}`);
    }
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Sentence Diagram</h1>
        <span className="app-subtitle">Reed–Kellogg syntactic diagrams</span>
      </header>

      <div className="app-body">
        <section className="left-panel">
          <Toolbar editorRef={editorRef} />

          <div className="editor-wrap">
            <TextEditor ref={editorRef} invalid={!parseResult.isValid} />
            {!parseResult.isValid && (
              <div className="parse-warning" title={parseResult.error}>
                ⚠ {parseResult.error}
              </div>
            )}
          </div>

          <div className="history-panel">
            <div className="history-buttons">
              <button type="button" onClick={reset} title="Revert to original text">
                Reset
              </button>
              <button type="button" onClick={undo} disabled={!canUndo}>
                Undo
              </button>
              <button type="button" onClick={redo} disabled={!canRedo}>
                Redo
              </button>
              <button type="button" onClick={() => setCommitting((v) => !v)}>
                Commit
              </button>
              <div className="export-menu">
                <button type="button" onClick={() => setExportOpen((v) => !v)}>
                  Export ▾
                </button>
                {exportOpen && (
                  <div className="export-dropdown">
                    <button type="button" onClick={handleExportJson}>
                      Export as JSON
                    </button>
                    <button type="button" onClick={handleExportJpg}>
                      Export as JPG
                    </button>
                    <button type="button" onClick={handleOpenFile}>
                      Open JSON…
                    </button>
                  </div>
                )}
              </div>
            </div>

            {committing && (
              <div className="commit-prompt">
                <input
                  autoFocus
                  placeholder="Commit label"
                  value={commitLabel}
                  onChange={(e) => setCommitLabel(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') confirmCommit();
                    if (e.key === 'Escape') setCommitting(false);
                  }}
                />
                <button type="button" onClick={confirmCommit}>
                  Save
                </button>
                <button type="button" onClick={() => setCommitting(false)}>
                  Cancel
                </button>
              </div>
            )}

            <CommitList />
          </div>

          {status && <div className="status-toast">{status}</div>}
        </section>

        <section className="right-panel">
          <DiagramCanvas text={currentText} stageRef={stageRef} />
        </section>
      </div>
    </div>
  );
}
