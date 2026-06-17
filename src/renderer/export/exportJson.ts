import type { DiagramDocument } from '../../shared/documentSchema';

/**
 * Writes the full document as a .json file. In Electron this goes through a
 * native save dialog; in a plain browser (e.g. running the renderer alone in a
 * Codespace) it falls back to a normal browser download.
 */
export async function exportJson(doc: DiagramDocument): Promise<void> {
  const json = JSON.stringify(doc, null, 2);
  if (window.electronApi?.exportJson) {
    const result = await window.electronApi.exportJson(doc);
    if (!result.ok && !result.canceled) {
      throw new Error(result.error ?? 'JSON export failed');
    }
    return;
  }
  downloadBlob(
    new Blob([json], { type: 'application/json' }),
    'sentence-diagram.json'
  );
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
