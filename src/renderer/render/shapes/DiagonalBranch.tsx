import { Line } from 'react-konva';

/**
 * Diagonal line used for the verb/direct-object divider (`/`), the indirect
 * object branch (`\`), and prepositional-phrase branches stepping down to a
 * nested baseline.
 */
export function DiagonalBranch({
  points,
  strokeWidth = 2
}: {
  points: number[];
  strokeWidth?: number;
}) {
  return (
    <Line points={points} stroke="#2a2a30" strokeWidth={strokeWidth} lineCap="round" />
  );
}
