/**
 * Parser data model. These types are intentionally free of any React or Konva
 * dependency so the parser layer can be unit-tested with plain data in/out.
 */

/** Point symbols split a baseline; they are never paired. */
export type PointKind = 'subjectVerb' | 'verbObject' | 'indirectObject';

/** Paired symbols wrap a span and create a branch off the baseline. */
export type PairedKind = 'modifier' | 'clause' | 'prepPhrase' | 'conjunction';

/** The grammatical role a baseline word plays at its own level. */
export type Role =
  | 'subject'
  | 'verb'
  | 'directObject'
  | 'indirectObject'
  | 'plain';

/** A grammar node is either the root baseline or a wrapped (paired) span. */
export type NodeType = 'root' | PairedKind;

export interface WordToken {
  type: 'word';
  value: string;
  index: number;
}

export interface PointToken {
  type: 'point';
  kind: PointKind;
  symbol: string;
  index: number;
}

export interface PairedToken {
  type: 'paired';
  kind: PairedKind;
  role: 'open' | 'close';
  symbol: string;
  index: number;
}

export type Token = WordToken | PointToken | PairedToken;

export interface TokenizeResult {
  tokens: Token[];
  isValid: boolean;
  error?: string;
}

/** A single word sitting on a baseline, with any branches hanging beneath it. */
export interface BaselineWord {
  id: string;
  text: string;
  role: Role;
  /** Modifier / clause / prepPhrase / conjunction branches anchored here. */
  branches: GrammarNode[];
  /** Character offset of this word's first glyph in the source text. */
  sourceStart?: number;
  /** Character offset just past this word's last glyph in the source text. */
  sourceEnd?: number;
}

/** A baseline level: the root sentence or any nested paired span. */
export interface GrammarNode {
  id: string;
  type: NodeType;
  words: BaselineWord[];
}

export interface ParseResult {
  tree: GrammarNode;
  isValid: boolean;
  error?: string;
}
