import { app } from 'electron';
import { promises as fs } from 'node:fs';
import { dirname, join } from 'node:path';
import type { DiagramDocument } from '../shared/documentSchema';

/** Fixed autosave location inside the per-user app-data directory. */
function autosavePath(): string {
  return join(app.getPath('userData'), 'autosave.json');
}

/** Directory holding one JSON file per diagram document. */
function documentsDir(): string {
  return join(app.getPath('userData'), 'documents');
}

function documentPath(id: string): string {
  return join(documentsDir(), `${id}.json`);
}

let migrated = false;

/**
 * One-time migration: if the old single-document autosave file exists and no
 * multi-document store has been created yet, import it as the first entry.
 */
async function migrateLegacyAutosave(): Promise<void> {
  if (migrated) return;
  migrated = true;
  try {
    const entries = await fs.readdir(documentsDir());
    if (entries.length > 0) return;
  } catch {
    /* documents dir doesn't exist yet — proceed with migration check */
  }
  const legacy = await readDocument();
  if (legacy) {
    await writeDocumentById(legacy);
  }
}

let pendingWrite: NodeJS.Timeout | null = null;
let latestDoc: DiagramDocument | null = null;
const DEBOUNCE_MS = 500;

/**
 * Writes the document to disk after a debounce window so a burst of saves
 * (e.g. while typing) collapses into a single write. Always persists the most
 * recently provided document.
 */
export function scheduleAutosave(doc: DiagramDocument): void {
  latestDoc = doc;
  if (pendingWrite) {
    clearTimeout(pendingWrite);
  }
  pendingWrite = setTimeout(() => {
    pendingWrite = null;
    if (latestDoc) {
      void writeDocument(latestDoc);
    }
  }, DEBOUNCE_MS);
}

/** Immediately writes the document to the autosave file. */
export async function writeDocument(doc: DiagramDocument): Promise<void> {
  const target = autosavePath();
  await fs.mkdir(dirname(target), { recursive: true });
  await fs.writeFile(target, JSON.stringify(doc, null, 2), 'utf-8');
}

/** Flushes any pending debounced autosave synchronously-ish (awaitable). */
export async function flushAutosave(): Promise<void> {
  if (pendingWrite) {
    clearTimeout(pendingWrite);
    pendingWrite = null;
  }
  if (latestDoc) {
    await writeDocument(latestDoc);
  }
}

/** Reads the autosaved document, returning null when absent or unreadable. */
export async function readDocument(): Promise<DiagramDocument | null> {
  try {
    const raw = await fs.readFile(autosavePath(), 'utf-8');
    return JSON.parse(raw) as DiagramDocument;
  } catch {
    return null;
  }
}

/** Lists every saved diagram document, migrating the legacy autosave first. */
export async function listDocuments(): Promise<DiagramDocument[]> {
  await migrateLegacyAutosave();
  try {
    const entries = await fs.readdir(documentsDir());
    const docs = await Promise.all(
      entries
        .filter((name) => name.endsWith('.json'))
        .map(async (name) => {
          try {
            const raw = await fs.readFile(join(documentsDir(), name), 'utf-8');
            return JSON.parse(raw) as DiagramDocument;
          } catch {
            return null;
          }
        })
    );
    return docs.filter((d): d is DiagramDocument => d !== null);
  } catch {
    return [];
  }
}

/** Reads a single diagram document by id, or null if absent/unreadable. */
export async function readDocumentById(id: string): Promise<DiagramDocument | null> {
  try {
    const raw = await fs.readFile(documentPath(id), 'utf-8');
    return JSON.parse(raw) as DiagramDocument;
  } catch {
    return null;
  }
}

/** Creates or overwrites a diagram document, keyed by its id. */
export async function writeDocumentById(doc: DiagramDocument): Promise<void> {
  await fs.mkdir(documentsDir(), { recursive: true });
  await fs.writeFile(documentPath(doc.id), JSON.stringify(doc, null, 2), 'utf-8');
}

/** Permanently removes a diagram document by id. */
export async function deleteDocumentById(id: string): Promise<void> {
  try {
    await fs.unlink(documentPath(id));
  } catch {
    /* already absent — nothing to do */
  }
}
