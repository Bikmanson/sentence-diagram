import { Group, Line, Rect } from 'react-konva';
import type { DiagramNode } from '../../layout/types';

const ACCENT = '#6ea8fe';

/**
 * Highlights the word the text caret currently sits in and draws a blinking
 * vertical caret line, so the diagram shows which part of the sentence the next
 * edit affects. `caretPos` is a character offset into the source text.
 */
export function CaretMarker({
  node,
  caretPos,
  blinkOn
}: {
  node: DiagramNode;
  caretPos: number;
  blinkOn: boolean;
}) {
  const top = node.y - node.fontSize - 6;
  const height = node.fontSize + 10;

  // Position the caret line within the word proportionally to the offset.
  const start = node.sourceStart ?? caretPos;
  const end = node.sourceEnd ?? caretPos;
  const span = Math.max(end - start, 1);
  const fraction = Math.min(Math.max((caretPos - start) / span, 0), 1);
  const caretX = node.x + fraction * node.width;

  return (
    <Group listening={false}>
      <Rect
        x={node.x - 3}
        y={top}
        width={node.width + 6}
        height={height}
        fill={ACCENT}
        opacity={0.14}
        cornerRadius={3}
      />
      {blinkOn && (
        <Line
          points={[caretX, top + 1, caretX, top + height - 1]}
          stroke={ACCENT}
          strokeWidth={1.5}
        />
      )}
    </Group>
  );
}
