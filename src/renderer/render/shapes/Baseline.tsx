import { Line } from 'react-konva';

/** Horizontal baseline segment carrying subject / verb / object. */
export function Baseline({ points }: { points: number[] }) {
  return (
    <Line points={points} stroke="#2a2a30" strokeWidth={2} lineCap="round" />
  );
}
