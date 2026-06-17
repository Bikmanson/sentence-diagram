import { Line } from 'react-konva';

/**
 * Vertical line used for the subject/verb divider (`|`) and the spine of a
 * subordinate clause branch dropping to a nested baseline.
 */
export function VerticalBranch({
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
