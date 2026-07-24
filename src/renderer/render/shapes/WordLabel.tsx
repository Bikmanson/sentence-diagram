import { Text } from 'react-konva';
import type { DiagramNode } from '../../layout/types';

/** Renders a single baseline word sitting just above its baseline. */
export function WordLabel({ node }: { node: DiagramNode }) {
  if (!node.text) return null;
  return (
    <Text
      text={node.text}
      x={node.x}
      y={node.y - node.fontSize - 2}
      width={node.width}
      align="center"
      wrap="none"
      fontSize={node.fontSize}
      fontFamily="'Georgia', 'Times New Roman', serif"
      fill="#1a1a1f"
      listening={false}
    />
  );
}
