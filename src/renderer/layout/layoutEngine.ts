import { cryptoRandomId } from '../../shared/documentSchema';
import type { BaselineWord, GrammarNode, Role } from '../parser/types';
import type { DiagramEdge, DiagramLayout, DiagramNode, EdgeType, LevelBox } from './types';

// Layout constants. All values are in canvas pixels.
const FONT = 18;
const CHAR_W = 0.62; // approximate average glyph width as a fraction of FONT
const MIN_WORD_W = FONT; // minimum cell width for very short / empty words
const WORD_GAP = 12; // horizontal gap between adjacent baseline words (≈ one space)
const LEFT_MARGIN = 48;
const TOP_MARGIN = 64;
const RIGHT_PAD = 56;
const BOTTOM_PAD = 56;

// Vertical drops from a parent baseline to a child branch baseline.
const CLAUSE_VGAP = 56;
const PREP_VGAP = 52;
const MOD_VGAP = 40;
const IO_VGAP = 44;
// Horizontal offsets of the child baseline start relative to the anchor.
const PREP_DX = 26;
const MOD_DX = 14;
const IO_DX = 20;
// Extra spacing inserted between stacked branches under the same word.
const BRANCH_STACK_GAP = 22;

/** Estimates rendered word width without touching the DOM (keeps layout pure). */
function wordWidth(text: string): number {
  return Math.max(text.length * FONT * CHAR_W, MIN_WORD_W);
}

function translateNode(n: DiagramNode, dx: number, dy: number): DiagramNode {
  return { ...n, x: n.x + dx, y: n.y + dy };
}

function translateEdge(e: DiagramEdge, dx: number, dy: number): DiagramEdge {
  const points = e.points.map((p, idx) => (idx % 2 === 0 ? p + dx : p + dy));
  return { ...e, points };
}

interface BranchStyle {
  vgap: number;
  dx: number;
  type: EdgeType;
  dashed: boolean;
}

function branchStyle(nodeType: GrammarNode['type']): BranchStyle {
  switch (nodeType) {
    case 'clause':
      return { vgap: CLAUSE_VGAP, dx: 0, type: 'clauseBranch', dashed: false };
    case 'prepPhrase':
      return { vgap: PREP_VGAP, dx: PREP_DX, type: 'prepPhraseBranch', dashed: false };
    case 'conjunction':
      return { vgap: MOD_VGAP, dx: MOD_DX, type: 'conjunctionConnector', dashed: true };
    case 'modifier':
    default:
      return { vgap: MOD_VGAP, dx: MOD_DX, type: 'modifierStem', dashed: false };
  }
}

interface Placed {
  word: BaselineWord;
  leftX: number;
  width: number;
  centerX: number;
  subtreeHeight: number;
}

/**
 * Lays out one baseline level (root or a nested span) in local coordinates with
 * the baseline at y = 0, content flowing right (+x) and branches hanging down
 * (+y). Recurses depth-first; each child branch is measured first so the parent
 * baseline can reserve enough width to sit above its nested content.
 */
function layoutLevel(node: GrammarNode): LevelBox {
  const nodes: DiagramNode[] = [];
  const edges: DiagramEdge[] = [];

  const mainWords = node.words.filter((w) => w.role !== 'indirectObject');
  const ioWords = node.words.filter((w) => w.role === 'indirectObject');

  let cursor = 0;
  let maxHeight = 0;
  const placed: Placed[] = [];

  for (const word of mainWords) {
    const ww = wordWidth(word.text);
    const anchorCenterRel = ww / 2;

    const branchNodes: DiagramNode[] = [];
    const branchEdges: DiagramEdge[] = [];
    let branchY = 0;
    let maxBranchRight = ww;
    let subtreeHeight = 0;

    for (const child of word.branches) {
      const box = layoutLevel(child);
      const style = branchStyle(child.type);
      const childBaselineY = branchY + style.vgap;
      const childLeftRel = anchorCenterRel + style.dx;

      for (const bn of box.nodes) {
        branchNodes.push(translateNode(bn, childLeftRel, childBaselineY));
      }
      for (const be of box.edges) {
        branchEdges.push(translateEdge(be, childLeftRel, childBaselineY));
      }

      // Connector from the anchor word down to the start of the child baseline.
      branchEdges.push({
        id: cryptoRandomId(),
        type: style.type,
        points: [anchorCenterRel, 0, childLeftRel + box.baselineLeft, childBaselineY],
        dashed: style.dashed
      });

      maxBranchRight = Math.max(maxBranchRight, childLeftRel + box.baselineRight);
      branchY = childBaselineY + box.height + BRANCH_STACK_GAP;
      subtreeHeight = Math.max(subtreeHeight, childBaselineY + box.height);
    }

    const cellWidth = Math.max(ww, maxBranchRight);
    const leftX = cursor;

    nodes.push({
      id: word.id,
      text: word.text,
      role: word.role,
      x: leftX,
      y: 0,
      width: ww,
      fontSize: FONT,
      sourceStart: word.sourceStart,
      sourceEnd: word.sourceEnd
    });
    for (const bn of branchNodes) nodes.push(translateNode(bn, leftX, 0));
    for (const be of branchEdges) edges.push(translateEdge(be, leftX, 0));

    placed.push({
      word,
      leftX,
      width: ww,
      centerX: leftX + anchorCenterRel,
      subtreeHeight
    });
    maxHeight = Math.max(maxHeight, subtreeHeight);
    cursor = leftX + cellWidth + WORD_GAP;
  }

  const baselineRight = placed.length
    ? placed[placed.length - 1].leftX + placed[placed.length - 1].width
    : 0;

  if (placed.length > 0) {
    edges.unshift({
      id: cryptoRandomId(),
      type: 'baseline',
      points: [0, 0, baselineRight, 0]
    });
  }

  addDividers(placed, edges);

  // Indirect object: drop onto a short baseline beneath the (last) verb word.
  if (ioWords.length > 0 && placed.length > 0) {
    const anchor =
      [...placed].reverse().find((p) => p.word.role === 'verb') ??
      placed[placed.length - 1];
    const ioNode: GrammarNode = {
      id: cryptoRandomId(),
      type: 'root',
      words: ioWords.map((w) => ({ ...w, role: 'plain' as Role }))
    };
    const box = layoutLevel(ioNode);
    const ioBaselineY = Math.max(anchor.subtreeHeight, 0) + IO_VGAP;
    const childLeft = anchor.centerX + IO_DX;

    for (const bn of box.nodes) nodes.push(translateNode(bn, childLeft, ioBaselineY));
    for (const be of box.edges) edges.push(translateEdge(be, childLeft, ioBaselineY));
    edges.push({
      id: cryptoRandomId(),
      type: 'indirectObjectBranch',
      points: [anchor.centerX, 0, childLeft + box.baselineLeft, ioBaselineY]
    });
    maxHeight = Math.max(maxHeight, ioBaselineY + box.height);
  }

  const width = Math.max(cursor - WORD_GAP, baselineRight, 0);
  return { nodes, edges, width, height: maxHeight, baselineLeft: 0, baselineRight };
}

/** Draws the `|` and `/` dividers at role transitions along the baseline. */
function addDividers(placed: Placed[], edges: DiagramEdge[]): void {
  for (let i = 1; i < placed.length; i += 1) {
    const prev = placed[i - 1];
    const cur = placed[i];
    const gapMid =
      (prev.leftX + prev.width + cur.leftX) / 2;

    if (prev.word.role === 'subject' && cur.word.role === 'verb') {
      // Short vertical line crossing the baseline.
      edges.push({
        id: cryptoRandomId(),
        type: 'subjectVerbDivider',
        points: [gapMid, -14, gapMid, 14]
      });
    } else if (prev.word.role === 'verb' && cur.word.role === 'directObject') {
      // Left-leaning diagonal crossing the baseline (leans back toward subject).
      edges.push({
        id: cryptoRandomId(),
        type: 'verbObjectDivider',
        points: [gapMid + 8, -15, gapMid - 8, 15]
      });
    }
  }
}

/** Public entry: lay out a full grammar tree into an absolute-positioned graph. */
export function layoutTree(tree: GrammarNode): DiagramLayout {
  const box = layoutLevel(tree);
  const nodes = box.nodes.map((n) => translateNode(n, LEFT_MARGIN, TOP_MARGIN));
  const edges = box.edges.map((e) => translateEdge(e, LEFT_MARGIN, TOP_MARGIN));
  return {
    nodes,
    edges,
    width: box.width + LEFT_MARGIN + RIGHT_PAD,
    height: box.height + TOP_MARGIN + BOTTOM_PAD
  };
}
