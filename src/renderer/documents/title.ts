import type { DiagramDocument } from '../../shared/documentSchema';

const MAX_TITLE_LENGTH = 40;

/** Derives a display title from a document's text — no separate title field. */
export function diagramTitle(doc: Pick<DiagramDocument, 'currentText' | 'originalText'>): string {
  const text = (doc.currentText || doc.originalText || '').trim();
  if (!text) return '';
  const firstLine = text.split('\n')[0].trim();
  if (firstLine.length <= MAX_TITLE_LENGTH) return firstLine;
  return firstLine.slice(0, MAX_TITLE_LENGTH).trimEnd() + '…';
}
