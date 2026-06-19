import { create } from 'zustand';
import {
  createEmptyDocument,
  cryptoRandomId,
  type CommitSnapshot,
  type DiagramDocument
} from '../../shared/documentSchema';

interface HistoryState {
  documentId: string;
  createdAt: string;
  originalText: string;
  currentText: string;
  undoStack: string[];
  redoStack: string[];
  commits: CommitSnapshot[];

  hydrate(doc: DiagramDocument): void;
  setText(text: string): void;
  undo(): void;
  redo(): void;
  reset(): void;
  addCommit(label: string): void;
  renameCommit(id: string, label: string): void;
  deleteCommit(id: string): void;
  loadCommit(id: string): void;
  toDocument(): DiagramDocument;
  canUndo(): boolean;
  canRedo(): boolean;
}

const empty = createEmptyDocument();

export const useHistoryStore = create<HistoryState>((set, get) => ({
  documentId: empty.id,
  createdAt: empty.createdAt,
  originalText: empty.originalText,
  currentText: empty.currentText,
  undoStack: empty.undoStack,
  redoStack: empty.redoStack,
  commits: empty.commits,

  hydrate(doc) {
    set({
      documentId: doc.id,
      createdAt: doc.createdAt,
      originalText: doc.originalText,
      currentText: doc.currentText,
      undoStack: [...doc.undoStack],
      redoStack: [...doc.redoStack],
      commits: [...doc.commits]
    });
  },

  setText(text) {
    const { currentText } = get();
    if (text === currentText) return;
    // Every text-level change pushes a snapshot and clears the redo branch.
    set((s) => ({
      undoStack: [...s.undoStack, currentText],
      redoStack: [],
      currentText: text
    }));
  },

  undo() {
    const { undoStack, currentText } = get();
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    set((s) => ({
      undoStack: s.undoStack.slice(0, -1),
      redoStack: [...s.redoStack, currentText],
      currentText: previous
    }));
  },

  redo() {
    const { redoStack, currentText } = get();
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    set((s) => ({
      redoStack: s.redoStack.slice(0, -1),
      undoStack: [...s.undoStack, currentText],
      currentText: next
    }));
  },

  reset() {
    const { currentText, originalText } = get();
    if (currentText === originalText) return;
    set((s) => ({
      undoStack: [...s.undoStack, currentText],
      redoStack: [],
      currentText: originalText
    }));
  },

  addCommit(label) {
    const snapshot: CommitSnapshot = {
      id: cryptoRandomId(),
      // Default unnamed commits to "Version N", counting all versions from 1.
      label: label.trim() || `Version ${get().commits.length + 1}`,
      createdAt: new Date().toISOString(),
      text: get().currentText
    };
    set((s) => ({ commits: [snapshot, ...s.commits] }));
  },

  renameCommit(id, label) {
    set((s) => ({
      commits: s.commits.map((c) =>
        c.id === id ? { ...c, label: label.trim() || c.label } : c
      )
    }));
  },

  deleteCommit(id) {
    set((s) => ({ commits: s.commits.filter((c) => c.id !== id) }));
  },

  loadCommit(id) {
    const commit = get().commits.find((c) => c.id === id);
    if (!commit) return;
    const { currentText } = get();
    if (commit.text === currentText) return;
    // Loading a commit is itself a normal undoable action.
    set((s) => ({
      undoStack: [...s.undoStack, currentText],
      redoStack: [],
      currentText: commit.text
    }));
  },

  toDocument() {
    const s = get();
    return {
      id: s.documentId,
      createdAt: s.createdAt,
      updatedAt: new Date().toISOString(),
      originalText: s.originalText,
      currentText: s.currentText,
      undoStack: s.undoStack,
      redoStack: s.redoStack,
      commits: s.commits
    };
  },

  canUndo() {
    return get().undoStack.length > 0;
  },
  canRedo() {
    return get().redoStack.length > 0;
  }
}));
