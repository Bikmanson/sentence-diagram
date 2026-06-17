import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import Konva from 'konva';
import { Stage, Layer, Group, Rect } from 'react-konva';
import { parse } from '../parser/buildTree';
import { layoutTree } from '../layout/layoutEngine';
import type { DiagramEdge } from '../layout/types';
import { Baseline } from './shapes/Baseline';
import { VerticalBranch } from './shapes/VerticalBranch';
import { DiagonalBranch } from './shapes/DiagonalBranch';
import { ModifierStem } from './shapes/ModifierStem';
import { ConjunctionConnector } from './shapes/ConjunctionConnector';
import { WordLabel } from './shapes/WordLabel';
import { useTranslation } from '../i18n/i18n';

const MIN_SCALE = 0.25;
const MAX_SCALE = 4;
const ZOOM_STEP = 1.06;

function EdgeShape({ edge }: { edge: DiagramEdge }) {
  switch (edge.type) {
    case 'baseline':
      return <Baseline points={edge.points} />;
    case 'subjectVerbDivider':
    case 'clauseBranch':
      return <VerticalBranch points={edge.points} />;
    case 'verbObjectDivider':
    case 'prepPhraseBranch':
    case 'indirectObjectBranch':
      return <DiagonalBranch points={edge.points} />;
    case 'modifierStem':
      return <ModifierStem points={edge.points} />;
    case 'conjunctionConnector':
      return <ConjunctionConnector points={edge.points} />;
    default:
      return null;
  }
}

export function DiagramCanvas({
  text,
  stageRef
}: {
  text: string;
  stageRef: RefObject<Konva.Stage>;
}) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 800, height: 600 });
  const [scale, setScale] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const layout = useMemo(() => {
    const { tree } = parse(text);
    return layoutTree(tree);
  }, [text]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () =>
      setSize({ width: el.clientWidth, height: el.clientHeight });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  function handleWheel(e: Konva.KonvaEventObject<WheelEvent>) {
    e.evt.preventDefault();
    const stage = stageRef.current;
    if (!stage) return;
    const pointer = stage.getPointerPosition();
    if (!pointer) return;
    const oldScale = scale;
    const direction = e.evt.deltaY > 0 ? 1 / ZOOM_STEP : ZOOM_STEP;
    const newScale = Math.min(
      MAX_SCALE,
      Math.max(MIN_SCALE, oldScale * direction)
    );
    const mousePoint = {
      x: (pointer.x - pos.x) / oldScale,
      y: (pointer.y - pos.y) / oldScale
    };
    setScale(newScale);
    setPos({
      x: pointer.x - mousePoint.x * newScale,
      y: pointer.y - mousePoint.y * newScale
    });
  }

  const isEmpty = layout.nodes.length === 0;

  return (
    <div
      className={isDragging ? 'diagram-canvas dragging' : 'diagram-canvas'}
      ref={containerRef}
    >
      {isEmpty && (
        <div className="diagram-empty">{t('diagram.empty')}</div>
      )}
      <Stage
        ref={stageRef}
        width={size.width}
        height={size.height}
        scaleX={scale}
        scaleY={scale}
        x={pos.x}
        y={pos.y}
        draggable
        onWheel={handleWheel}
        onDragStart={() => setIsDragging(true)}
        onDragEnd={(e) => {
          setIsDragging(false);
          setPos({ x: e.target.x(), y: e.target.y() });
        }}
      >
        <Layer>
          <Group>
            {/* Paper backing so JPEG exports (no alpha) render on white. */}
            <Rect
              x={0}
              y={0}
              width={layout.width}
              height={layout.height}
              fill="#fbfbf7"
              listening={false}
            />
            {layout.edges.map((edge) => (
              <EdgeShape key={edge.id} edge={edge} />
            ))}
            {layout.nodes.map((node) => (
              <WordLabel key={node.id} node={node} />
            ))}
          </Group>
        </Layer>
      </Stage>
    </div>
  );
}
