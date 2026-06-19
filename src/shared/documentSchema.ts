/**
 * Authoritative document schema shared between the Electron main process,
 * the preload bridge, and the renderer. Do not redesign the document shape.
 */

export interface CommitSnapshot {
  id: string;
  label: string;
  createdAt: string; // ISO-8601
  text: string; // annotated sentence text at commit time
}

export interface DiagramDocument {
  id: string;
  /** Optional custom name; when set it overrides the auto-derived title. */
  name?: string;
  createdAt: string; // ISO-8601
  updatedAt: string; // ISO-8601
  originalText: string; // text as first pasted/typed in this session (Reset target)
  currentText: string; // text currently in the editor
  undoStack: string[]; // past text snapshots, most recent last
  redoStack: string[]; // future text snapshots (post-undo), most recent last
  commits: CommitSnapshot[];
}

/**
 * Generates a reasonably unique id. Uses the Web Crypto / Node crypto
 * `randomUUID` when available, falling back to a timestamp+random scheme so
 * the function works in any of: renderer, preload, or main process.
 */
export function cryptoRandomId(): string {
  const g = globalThis as unknown as {
    crypto?: { randomUUID?: () => string };
  };
  if (g.crypto && typeof g.crypto.randomUUID === 'function') {
    return g.crypto.randomUUID();
  }
  return (
    Date.now().toString(36) +
    '-' +
    Math.random().toString(36).slice(2, 10) +
    Math.random().toString(36).slice(2, 10)
  );
}

/** Creates a fresh, empty document. */
export function createEmptyDocument(): DiagramDocument {
  const now = new Date().toISOString();
  return {
    id: cryptoRandomId(),
    createdAt: now,
    updatedAt: now,
    originalText: '',
    currentText: '',
    undoStack: [],
    redoStack: [],
    commits: []
  };
}

/** Result of a save/export bridge operation. */
export interface BridgeResult {
  ok: boolean;
  /** Absolute path written to, when applicable. */
  path?: string;
  /** True when the user cancelled a native dialog. */
  canceled?: boolean;
  /** Human-readable error message when `ok` is false. */
  error?: string;
}

/**
 * The contract exposed to the renderer via `contextBridge` in preload.ts.
 * The renderer must only touch the filesystem / dialogs through this surface.
 */
export interface ElectronBridgeApi {
  /** Loads the autosaved document, or null if none exists yet. */
  loadDocument(): Promise<DiagramDocument | null>;
  /** Persists the full document to the fixed autosave location. */
  saveDocument(doc: DiagramDocument): Promise<BridgeResult>;
  /** Opens a native picker for a previously-exported .json document. */
  openDocumentFile(): Promise<DiagramDocument | null>;
  /** Writes the full document to a user-chosen .json path. */
  exportJson(doc: DiagramDocument): Promise<BridgeResult>;
  /** Writes a JPG (from a data URL) to a user-chosen .jpg path. */
  exportJpg(dataUrl: string): Promise<BridgeResult>;
  /** Lists every saved diagram document. */
  listDocuments(): Promise<DiagramDocument[]>;
  /** Reads a single diagram document by id, or null if absent. */
  getDocument(id: string): Promise<DiagramDocument | null>;
  /** Creates or updates a diagram document, keyed by its id. */
  saveDocumentById(doc: DiagramDocument): Promise<BridgeResult>;
  /** Permanently removes a diagram document by id. */
  deleteDocument(id: string): Promise<BridgeResult>;
}

declare global {
  interface Window {
    electronApi: ElectronBridgeApi;
  }
}
