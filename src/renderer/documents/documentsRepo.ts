import type { DiagramDocument } from '../../shared/documentSchema';

const DOCS_STORAGE_KEY = 'sentence-diagram:documents';
const LEGACY_AUTOSAVE_KEY = 'sentence-diagram:autosave';

type DocMap = Record<string, DiagramDocument>;

function readDocMap(): DocMap {
  try {
    const raw = window.localStorage.getItem(DOCS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as DocMap) : {};
  } catch {
    return {};
  }
}

function writeDocMap(map: DocMap): void {
  try {
    window.localStorage.setItem(DOCS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    /* storage full / unavailable — ignore */
  }
}

let migrated = false;

/** One-time migration of the old single-document localStorage key. */
function migrateLegacyAutosave(): DocMap {
  const map = readDocMap();
  if (migrated) return map;
  migrated = true;
  if (Object.keys(map).length > 0) return map;
  try {
    const raw = window.localStorage.getItem(LEGACY_AUTOSAVE_KEY);
    if (!raw) return map;
    const legacy = JSON.parse(raw) as DiagramDocument;
    map[legacy.id] = legacy;
    writeDocMap(map);
  } catch {
    /* nothing to migrate */
  }
  return map;
}

/** Repository abstraction over Electron IPC vs. browser localStorage. */
export const documentsRepo = {
  async list(): Promise<DiagramDocument[]> {
    if (window.electronApi) return window.electronApi.listDocuments();
    return Object.values(migrateLegacyAutosave());
  },

  async get(id: string): Promise<DiagramDocument | null> {
    if (window.electronApi) return window.electronApi.getDocument(id);
    return migrateLegacyAutosave()[id] ?? null;
  },

  async save(doc: DiagramDocument): Promise<void> {
    if (window.electronApi) {
      await window.electronApi.saveDocumentById(doc);
      return;
    }
    const map = migrateLegacyAutosave();
    map[doc.id] = doc;
    writeDocMap(map);
  },

  async remove(id: string): Promise<void> {
    if (window.electronApi) {
      await window.electronApi.deleteDocument(id);
      return;
    }
    const map = migrateLegacyAutosave();
    delete map[id];
    writeDocMap(map);
  }
};
