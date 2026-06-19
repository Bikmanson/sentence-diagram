import type { DiagramDocument } from '../../shared/documentSchema';

const MAX_TITLE_LENGTH = 40;

/** Returns the document's custom name if set, else derives one from its text. */
export function diagramTitle(
  doc: Pick<DiagramDocument, 'currentText' | 'originalText' | 'name'>
): string {
  if (doc.name && doc.name.trim()) return doc.name.trim();
  const text = (doc.currentText || doc.originalText || '').trim();
  if (!text) return '';
  const firstLine = text.split('\n')[0].trim();
  if (firstLine.length <= MAX_TITLE_LENGTH) return firstLine;
  return firstLine.slice(0, MAX_TITLE_LENGTH).trimEnd() + '…';
}
