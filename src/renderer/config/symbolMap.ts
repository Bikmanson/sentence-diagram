/**
 * Typed accessor over `symbolMap.json`. Both the parser (via matchers) and the
 * toolbar (via toolbar items) read from here, so editing `symbolMap.json`
 * changes parsing and toolbar behavior together without touching other code.
 */
import rawMap from './symbolMap.json';
import type { PairedKind, PointKind } from '../parser/types';

interface PointEntry {
  symbol: string;
  type: 'point';
  label: string;
}
interface PairedEntry {
  open: string;
  close: string;
  type: 'paired';
  label: string;
}
type RawEntry = PointEntry | PairedEntry;

const map = rawMap as unknown as Record<string, RawEntry>;

/** Maps the JSON config keys to the parser's internal kind identifiers. */
const POINT_KEY_TO_KIND: Record<string, PointKind> = {
  subjectVerbBoundary: 'subjectVerb',
  verbObjectBoundary: 'verbObject',
  indirectObjectBoundary: 'indirectObject'
};
const PAIRED_KEY_TO_KIND: Record<string, PairedKind> = {
  modifier: 'modifier',
  subordinateClause: 'clause',
  prepositionalPhrase: 'prepPhrase',
  conjunction: 'conjunction'
};

export interface PointMatcher {
  type: 'point';
  marker: string;
  kind: PointKind;
}
export interface PairedMatcher {
  type: 'paired';
  marker: string;
  kind: PairedKind;
}
export type Matcher = PointMatcher | PairedMatcher;

/**
 * All symbol matchers, sorted by marker length descending so the tokenizer
 * always prefers the longest match (e.g. `!!` over `!`, `\\` over `\`).
 */
export const matchers: Matcher[] = buildMatchers();

function buildMatchers(): Matcher[] {
  const out: Matcher[] = [];
  for (const [key, entry] of Object.entries(map)) {
    if (entry.type === 'point' && POINT_KEY_TO_KIND[key]) {
      out.push({ type: 'point', marker: entry.symbol, kind: POINT_KEY_TO_KIND[key] });
    } else if (entry.type === 'paired' && PAIRED_KEY_TO_KIND[key]) {
      // open === close for every paired symbol in this grammar.
      out.push({ type: 'paired', marker: entry.open, kind: PAIRED_KEY_TO_KIND[key] });
    }
  }
  return out.sort((a, b) => b.marker.length - a.marker.length);
}

export interface ToolbarItem {
  key: string;
  label: string;
  type: 'point' | 'paired';
  /** Text inserted at the caret. */
  insert: string;
  /** Caret offset within `insert` after insertion. */
  caretOffset: number;
}

/** Toolbar metadata derived from the same config the parser uses. */
export const toolbarItems: ToolbarItem[] = Object.entries(map).map(
  ([key, entry]) => {
    if (entry.type === 'point') {
      return {
        key,
        label: entry.label,
        type: 'point' as const,
        insert: entry.symbol,
        caretOffset: entry.symbol.length
      };
    }
    // Paired: insert a single marker. The tokenizer toggles open vs. close via
    // its stack, so one click opens the span and the next click closes it.
    return {
      key,
      label: entry.label,
      type: 'paired' as const,
      insert: entry.open,
      caretOffset: entry.open.length
    };
  }
);
