import { Line } from 'react-konva';

/** Short slanted stem dropping a modifier below the word it modifies. */
export function ModifierStem({ points }: { points: number[] }) {
  return (
    <Line points={points} stroke="#3a3a44" strokeWidth={1.5} lineCap="round" />
  );
}
