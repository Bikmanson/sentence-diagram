import { describe, it, expect } from 'vitest';
import { tokenize } from './tokenizer';
import { parse } from './buildTree';
import type { GrammarNode } from './types';

function words(node: GrammarNode): string[] {
  return node.words.map((w) => w.text);
}

describe('tokenizer', () => {
  it('splits words and point symbols without whitespace', () => {
    const { tokens, isValid } = tokenize('Я|кажу/вам');
    expect(isValid).toBe(true);
    expect(tokens.map((t) => t.type)).toEqual([
      'word',
      'point',
      'word',
      'point',
      'word'
    ]);
  });

  it('prefers the longest marker (!! over !, \\\\ over \\)', () => {
    const { tokens } = tokenize('!!a!! \\\\b\\\\');
    const paired = tokens.filter((t) => t.type === 'paired');
    expect(paired.map((t) => (t as { kind: string }).kind)).toEqual([
      'clause',
      'clause',
      'prepPhrase',
      'prepPhrase'
    ]);
  });

  it('reports imbalance without throwing', () => {
    const res = tokenize('a !!unclosed');
    expect(res.isValid).toBe(false);
    expect(res.error).toBeTruthy();
  });

  it('toggles nested same-delimiter pairs correctly', () => {
    const res = tokenize('!!a !b! c!!');
    expect(res.isValid).toBe(true);
    const roles = res.tokens
      .filter((t) => t.type === 'paired')
      .map((t) => (t as { role: string }).role);
    expect(roles).toEqual(['open', 'open', 'close', 'close']);
  });
});

describe('buildTree', () => {
  it('assigns subject / verb / object roles across boundaries', () => {
    const { tree } = parse('Я|кажу/вам');
    expect(tree.words.map((w) => w.role)).toEqual([
      'subject',
      'verb',
      'directObject'
    ]);
  });

  it('nests a subordinate clause under its anchor word', () => {
    const { tree, isValid } = parse('Я|кажу !!що Ісус|говорить!!');
    expect(isValid).toBe(true);
    const kazhu = tree.words.find((w) => w.text === 'кажу');
    expect(kazhu?.branches).toHaveLength(1);
    const clause = kazhu!.branches[0];
    expect(clause.type).toBe('clause');
    expect(words(clause)).toEqual(['що', 'Ісус', 'говорить']);
    expect(clause.words.find((w) => w.text === 'Ісус')?.role).toBe('subject');
    expect(clause.words.find((w) => w.text === 'говорить')?.role).toBe('verb');
  });

  it('attaches a modifier to the preceding word', () => {
    const { tree } = parse('Ісус|!швидко! говорить');
    // The modifier opens before "говорить" — anchored to the prior word "Ісус".
    const isus = tree.words.find((w) => w.text === 'Ісус');
    expect(isus?.branches[0]?.type).toBe('modifier');
    expect(words(isus!.branches[0])).toEqual(['швидко']);
  });

  it('parses deeply nested mixed spans without throwing', () => {
    const input = 'a|b/c !!d|e \\\\f g\\\\ !h!!! &і&';
    const { tree } = parse(input);
    expect(tree.type).toBe('root');
    expect(tree.words.length).toBeGreaterThan(0);
  });
});
