import type { Role } from '../parser/types';

/** A positioned word ready to render. `y` is the baseline y; text sits above. */
export interface DiagramNode {
  id: string;
  text: string;
  role: Role;
  x: number; // left edge of the word
  y: number; // baseline y
  width: number;
  fontSize: number;
  /** Source character range this word covers, for caret mapping. */
  sourceStart?: number;
  sourceEnd?: number;
}

export type EdgeType =
  | 'baseline'
  | 'subjectVerbDivider'
  | 'verbObjectDivider'
  | 'indirectObjectBranch'
  | 'modifierStem'
  | 'clauseBranch'
  | 'prepPhraseBranch'
  | 'conjunctionConnector';

/** A positioned line/connector. `points` is a flat [x1,y1,x2,y2,...] list. */
export interface DiagramEdge {
  id: string;
  type: EdgeType;
  points: number[];
  dashed?: boolean;
}

export interface DiagramLayout {
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  width: number;
  height: number;
}

/** Internal: a laid-out baseline level in local coordinates (baseline at y=0). */
export interface LevelBox {
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  width: number;
  height: number; // downward extent below the baseline
  baselineLeft: number;
  baselineRight: number;
}
