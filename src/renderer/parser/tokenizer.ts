import { matchers } from '../config/symbolMap';
import type { PairedKind, Token, TokenizeResult } from './types';

/**
 * Scans raw annotated text into a flat token stream. Paired symbols share the
 * same open/close marker, so open vs. close is resolved by a toggle stack:
 * a marker that matches the top of the stack closes it, otherwise it opens a
 * new span. Imbalanced input never throws — it is reported via `isValid`.
 */
export function tokenize(input: string): TokenizeResult {
  const tokens: Token[] = [];
  const stack: PairedKind[] = [];
  let buffer = '';
  let bufferStart = 0;
  let i = 0;

  const flush = (): void => {
    if (buffer.length > 0) {
      tokens.push({ type: 'word', value: buffer, index: bufferStart });
      buffer = '';
    }
  };

  while (i < input.length) {
    const ch = input[i];

    if (/\s/.test(ch)) {
      flush();
      i += 1;
      continue;
    }

    let matched = false;
    for (const m of matchers) {
      if (input.startsWith(m.marker, i)) {
        flush();
        if (m.type === 'point') {
          tokens.push({ type: 'point', kind: m.kind, symbol: m.marker, index: i });
        } else {
          const top = stack[stack.length - 1];
          if (top === m.kind) {
            stack.pop();
            tokens.push({
              type: 'paired',
              kind: m.kind,
              role: 'close',
              symbol: m.marker,
              index: i
            });
          } else {
            stack.push(m.kind);
            tokens.push({
              type: 'paired',
              kind: m.kind,
              role: 'open',
              symbol: m.marker,
              index: i
            });
          }
        }
        i += m.marker.length;
        matched = true;
        break;
      }
    }

    if (!matched) {
      if (buffer.length === 0) {
        bufferStart = i;
      }
      buffer += ch;
      i += 1;
    }
  }

  flush();

  const isValid = stack.length === 0;
  return {
    tokens,
    isValid,
    error: isValid
      ? undefined
      : `Unbalanced "${stack[stack.length - 1]}" symbol — close it to complete the diagram.`
  };
}
