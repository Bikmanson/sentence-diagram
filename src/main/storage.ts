import { app } from 'electron';
import { promises as fs } from 'node:fs';
import { dirname, join } from 'node:path';
import type { DiagramDocument } from '../shared/documentSchema';

/** Fixed autosave location inside the per-user app-data directory. */
function autosavePath(): string {
  return join(app.getPath('userData'), 'autosave.json');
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
