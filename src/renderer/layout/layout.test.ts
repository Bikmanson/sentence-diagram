import { describe, it, expect } from 'vitest';
import { parse } from '../parser/buildTree';
import { layoutTree } from './layoutEngine';

function layoutOf(text: string) {
  return layoutTree(parse(text).tree);
}

describe('layoutEngine', () => {
  it('produces no nodes for empty input', () => {
    const l = layoutOf('');
    expect(l.nodes).toHaveLength(0);
    expect(l.edges).toHaveLength(0);
  });

  it('lays out a baseline with subject/verb/object dividers', () => {
    const l = layoutOf('Я|кажу/вам');
    expect(l.nodes.map((n) => n.text)).toEqual(['Я', 'кажу', 'вам']);
    const edgeTypes = l.edges.map((e) => e.type);
    expect(edgeTypes).toContain('baseline');
    expect(edgeTypes).toContain('subjectVerbDivider');
    expect(edgeTypes).toContain('verbObjectDivider');
    // Words flow strictly left to right.
    const xs = l.nodes.map((n) => n.x);
    expect(xs[0]).toBeLessThan(xs[1]);
    expect(xs[1]).toBeLessThan(xs[2]);
  });

  it('drops a clause branch below the canvas and expands the height', () => {
    const flat = layoutOf('Я|кажу');
    const nested = layoutOf('Я|кажу !!що Ісус|говорить!!');
    // Nested clause words appear and the canvas grows taller.
    expect(nested.nodes.map((n) => n.text)).toEqual(
      expect.arrayContaining(['що', 'Ісус', 'говорить'])
    );
    expect(nested.height).toBeGreaterThan(flat.height);
    expect(nested.edges.some((e) => e.type === 'clauseBranch')).toBe(true);
  });

  it('renders a dashed conjunction connector', () => {
    const l = layoutOf('кіт &і& пес');
    const conj = l.edges.find((e) => e.type === 'conjunctionConnector');
    expect(conj?.dashed).toBe(true);
  });

  it('never produces NaN coordinates for deep nesting', () => {
    const l = layoutOf('a|b/c !!d|e \\\\f g\\\\!! !h!');
    const allFinite =
      l.nodes.every((n) => Number.isFinite(n.x) && Number.isFinite(n.y)) &&
      l.edges.every((e) => e.points.every((p) => Number.isFinite(p)));
    expect(allFinite).toBe(true);
  });
});
