import { cryptoRandomId } from '../../shared/documentSchema';
import { tokenize } from './tokenizer';
import type {
  BaselineWord,
  GrammarNode,
  NodeType,
  ParseResult,
  Role
} from './types';

/**
 * Parses annotated text into a recursive `GrammarNode` tree.
 *
 * - Point symbols change the current role on the active baseline level.
 * - A paired open marker recurses into a child node of the matching kind,
 *   consuming tokens until its matching close marker, then resumes the parent.
 * - Branches anchor to the word immediately preceding the open marker; if none
 *   precedes, they attach to the first word that follows.
 *
 * Imbalanced input is tolerated: an unclosed span simply extends to the end of
 * the stream (best-effort partial tree), and `isValid` reflects the imbalance.
 */
export function parse(input: string): ParseResult {
  const { tokens, isValid, error } = tokenize(input);
  let pos = 0;

  const build = (nodeType: NodeType): GrammarNode => {
    const node: GrammarNode = { id: cryptoRandomId(), type: nodeType, words: [] };
    let role: Role = 'subject';
    let lastWord: BaselineWord | null = null;
    let pending: GrammarNode[] = [];

    const addWord = (
      text: string,
      sourceStart?: number,
      sourceEnd?: number
    ): BaselineWord => {
      const word: BaselineWord = {
        id: cryptoRandomId(),
        text,
        role,
        branches: [],
        sourceStart,
        sourceEnd
      };
      if (pending.length > 0) {
        word.branches.push(...pending);
        pending = [];
      }
      node.words.push(word);
      return word;
    };

    while (pos < tokens.length) {
      const t = tokens[pos];

      if (t.type === 'paired' && t.role === 'close') {
        pos += 1; // consume the close marker that ends this level
        break;
      }

      if (t.type === 'word') {
        lastWord = addWord(t.value, t.index, t.index + t.value.length);
        pos += 1;
        continue;
      }

      if (t.type === 'point') {
        if (t.kind === 'subjectVerb') role = 'verb';
        else if (t.kind === 'verbObject') role = 'directObject';
        else role = 'indirectObject';
        pos += 1;
        continue;
      }

      // paired open marker -> recurse into a child branch
      pos += 1; // consume the open marker
      const child = build(t.kind);
      if (lastWord) {
        lastWord.branches.push(child);
      } else {
        pending.push(child);
      }
    }

    // Branches that never found an anchor word: attach to the first word, or
    // create an empty anchor word to hold them if the level has no words.
    if (pending.length > 0) {
      if (node.words.length > 0) {
        node.words[0].branches.push(...pending);
      } else {
        node.words.push({
          id: cryptoRandomId(),
          text: '',
          role: 'plain',
          branches: pending
        });
      }
    }

    return node;
  };

  const tree = build('root');
  return { tree, isValid, error };
}
