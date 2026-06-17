import type { DiagramDocument } from '../../shared/documentSchema';

/** Sends the full document to the main process to be written as a .json file. */
export async function exportJson(doc: DiagramDocument): Promise<void> {
  const result = await window.electronApi.exportJson(doc);
  if (!result.ok && !result.canceled) {
    throw new Error(result.error ?? 'JSON export failed');
  }
}
