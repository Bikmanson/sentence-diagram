import { Line } from 'react-konva';

/** Distinct dashed connector linking coordinate elements joined by `&...&`. */
export function ConjunctionConnector({ points }: { points: number[] }) {
  return (
    <Line
      points={points}
      stroke="#9a6a2a"
      strokeWidth={1.5}
      dash={[6, 4]}
      lineCap="round"
    />
  );
}
