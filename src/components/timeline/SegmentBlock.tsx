import { useRef } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { Segment } from '@/types/project';
import { resizeSegment } from '@/lib/segmentEdit';
import { formatDurationLabel } from '@/lib/time';
import { useProjectStore } from '@/store/projectStore';
import { useUiStore } from '@/store/uiStore';

interface SegmentBlockProps {
  trackId: string;
  segment: Segment;
  color: string;
  duration: number;
}

type DragEdge = 'start' | 'end';

interface DragState {
  edge: DragEdge;
  startX: number;
  start: number;
  end: number;
}

export function SegmentBlock({ trackId, segment, color, duration }: SegmentBlockProps) {
  const zoom = useUiStore((state) => state.zoom);
  const selectedTrackId = useUiStore((state) => state.selectedTrackId);
  const selectedSegmentId = useUiStore((state) => state.selectedSegmentId);
  const selectSegment = useUiStore((state) => state.selectSegment);
  const updateSegment = useProjectStore((state) => state.updateSegment);
  const dragRef = useRef<DragState | null>(null);

  const isSelected = selectedSegmentId === segment.id && selectedTrackId === trackId;
  const width = Math.max(2, (segment.end - segment.start) * zoom);

  const beginDrag = (edge: DragEdge) => (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    selectSegment(trackId, segment.id);
    dragRef.current = { edge, startX: event.clientX, start: segment.start, end: segment.end };

    const onPointerMove = (moveEvent: PointerEvent): void => {
      const drag = dragRef.current;
      if (!drag) return;
      const deltaSeconds = (moveEvent.clientX - drag.startX) / zoom;
      const next = resizeSegment(
        { start: drag.start, end: drag.end },
        drag.edge,
        deltaSeconds,
        { duration },
      );
      updateSegment(trackId, segment.id, next);
    };

    const onPointerUp = (): void => {
      dragRef.current = null;
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
  };

  return (
    <div
      data-segment-id={segment.id}
      className={`group absolute inset-y-1.5 cursor-pointer overflow-hidden rounded-md border text-[10px] transition-shadow select-none ${
        isSelected ? 'z-10 ring-2 ring-accent/80' : 'hover:brightness-110'
      }`}
      style={{
        left: `${segment.start * zoom}px`,
        width: `${width}px`,
        backgroundColor: `${color}2e`,
        borderColor: color,
      }}
      title={segment.note ?? `${segment.start.toFixed(2)}s – ${segment.end.toFixed(2)}s`}
      onClick={(event) => {
        event.stopPropagation();
        selectSegment(trackId, segment.id);
      }}
    >
      {width > 48 ? (
        <span className="pointer-events-none absolute inset-x-2 top-1/2 -translate-y-1/2 truncate text-ink/90">
          {segment.note ?? formatDurationLabel(segment.end - segment.start)}
        </span>
      ) : null}

      <div
        role="separator"
        aria-label="Resize segment start"
        className={`absolute inset-y-0 left-0 w-2 cursor-ew-resize bg-white/50 transition-opacity ${
          isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-70'
        }`}
        onPointerDown={beginDrag('start')}
      />
      <div
        role="separator"
        aria-label="Resize segment end"
        className={`absolute inset-y-0 right-0 w-2 cursor-ew-resize bg-white/50 transition-opacity ${
          isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-70'
        }`}
        onPointerDown={beginDrag('end')}
      />
    </div>
  );
}
