import { useMemo } from 'react';
import { useTimelineDuration } from '@/hooks/useTimelineDuration';
import { formatRulerLabel } from '@/lib/time';
import {
  TRACK_HEADER_WIDTH,
  chooseTickInterval,
  generateTicks,
  timelineWidth,
} from '@/lib/timeline';
import { useAudioStore } from '@/store/audioStore';
import { useUiStore } from '@/store/uiStore';
import { PlayheadLine } from '@/components/timeline/PlayheadLine';

export function TimeRuler() {
  const duration = useTimelineDuration();
  const zoom = useUiStore((state) => state.zoom);
  const scrollLeft = useAudioStore((state) => state.scrollLeft);
  const interval = chooseTickInterval(zoom);
  const ticks = useMemo(() => generateTicks(duration, interval), [duration, interval]);

  return (
    <div className="flex h-8 shrink-0 items-stretch border-b border-line bg-app/80">
      <div
        className="flex shrink-0 items-center border-r border-line px-3 text-[10px] uppercase tracking-[0.16em] text-muted"
        style={{ width: TRACK_HEADER_WIDTH }}
      >
        Timeline
      </div>
      <div
        className="relative min-w-0 flex-1 overflow-hidden select-none"
        role="presentation"
        data-testid="ruler"
      >
        <div
          className="absolute inset-y-0 left-0"
          style={{ width: timelineWidth(duration, zoom), transform: `translateX(${-scrollLeft}px)` }}
        >
          {ticks.map((tick) => (
            <div
              key={tick}
              className="absolute inset-y-0 border-l border-line/80"
              style={{ left: `${tick * zoom}px` }}
            >
              <span className="absolute top-1 left-1 font-mono text-[10px] whitespace-nowrap text-muted">
                {formatRulerLabel(tick, interval)}
              </span>
            </div>
          ))}
          <PlayheadLine />
        </div>
      </div>
    </div>
  );
}
