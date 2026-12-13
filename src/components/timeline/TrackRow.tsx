import { Trash2 } from 'lucide-react';
import type { Track } from '@/types/project';
import { useTimelineDuration } from '@/hooks/useTimelineDuration';
import { TRACK_HEADER_WIDTH, timelineWidth, chooseTickInterval } from '@/lib/timeline';
import { useAudioStore } from '@/store/audioStore';
import { useProjectStore } from '@/store/projectStore';
import { useUiStore } from '@/store/uiStore';
import { PendingSegment } from '@/components/timeline/PendingSegment';
import { PlayheadLine } from '@/components/timeline/PlayheadLine';
import { SegmentBlock } from '@/components/timeline/SegmentBlock';

interface TrackRowProps {
  track: Track;
}

export function TrackRow({ track }: TrackRowProps) {
  const duration = useTimelineDuration();
  const zoom = useUiStore((state) => state.zoom);
  const scrollLeft = useAudioStore((state) => state.scrollLeft);
  const selectedTrackId = useUiStore((state) => state.selectedTrackId);
  const pendingAnnotation = useUiStore((state) => state.pendingAnnotation);
  const selectTrack = useUiStore((state) => state.selectTrack);
  const removeTrack = useProjectStore((state) => state.removeTrack);

  const isSelected = selectedTrackId === track.id;
  const gridSize = chooseTickInterval(zoom) * zoom;

  return (
    <div
      className={`flex shrink-0 items-stretch border-b border-line/80 ${
        isSelected ? 'bg-accent/5' : 'bg-panel/20 hover:bg-panel/40'
      }`}
    >
      <div
        className={`flex shrink-0 flex-col justify-center gap-0.5 border-r px-2.5 py-2 ${
          isSelected ? 'border-accent/50 bg-accent/10' : 'border-line'
        }`}
        style={{ width: TRACK_HEADER_WIDTH }}
      >
        <button
          type="button"
          className="flex min-w-0 items-center gap-2 text-left"
          onClick={() => selectTrack(isSelected ? null : track.id)}
          title={isSelected ? 'Deselect track' : 'Select track for Spacebar annotation'}
        >
          <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: track.color }} />
          <span className="truncate text-xs font-medium">{track.name}</span>
          <span className="ml-auto shrink-0 text-[10px] text-muted">{track.segments.length}</span>
        </button>
        <div className="flex items-center gap-1">
          <span className="min-w-0 flex-1 truncate text-[10px] text-muted">
            {isSelected ? 'Selected · Space marks' : 'Click to select'}
          </span>
          <button
            type="button"
            className="rounded p-0.5 text-muted transition-colors hover:bg-elevated hover:text-danger"
            onClick={() => removeTrack(track.id)}
            title={`Delete “${track.name}” track`}
            aria-label={`Delete ${track.name} track`}
          >
            <Trash2 className="size-3" />
          </button>
        </div>
      </div>

      <div
        className="relative h-14 min-w-0 flex-1 cursor-default overflow-hidden"
        role="presentation"
        data-track-id={track.id}
        onClick={() => {
          // Seeking is intentionally waveform-only: a click that follows an edge
          // drag must never move the playhead.
          selectTrack(track.id);
        }}
      >
        <div
          className="absolute inset-y-0 left-0"
          style={{
            width: timelineWidth(duration, zoom),
            transform: `translateX(${-scrollLeft}px)`,
            backgroundImage:
              gridSize > 0
                ? `repeating-linear-gradient(to right, var(--bp-line) 0 1px, transparent 1px ${gridSize}px)`
                : undefined,
            opacity: 0.9,
          }}
        >
          {track.segments.map((segment) => (
            <SegmentBlock
              key={segment.id}
              trackId={track.id}
              segment={segment}
              color={track.color}
              duration={duration}
            />
          ))}
          {pendingAnnotation?.trackId === track.id ? (
            <PendingSegment
              trackId={track.id}
              start={pendingAnnotation.start}
              color={track.color}
            />
          ) : null}
          <PlayheadLine />
        </div>
      </div>
    </div>
  );
}
