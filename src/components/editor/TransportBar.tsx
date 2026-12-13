import { LoaderCircle, Pause, Play, Square, ZoomIn, ZoomOut } from 'lucide-react';
import { useTimelineDuration } from '@/hooks/useTimelineDuration';
import { DEFAULT_ZOOM, MAX_ZOOM, MIN_ZOOM } from '@/lib/timeline';
import { formatTimecode } from '@/lib/time';
import { useAudioStore } from '@/store/audioStore';
import { useUiStore } from '@/store/uiStore';

export function TransportBar() {
  const status = useAudioStore((state) => state.status);
  const isPlaying = useAudioStore((state) => state.isPlaying);
  const currentTime = useAudioStore((state) => state.currentTime);
  const play = useAudioStore((state) => state.play);
  const pause = useAudioStore((state) => state.pause);
  const stop = useAudioStore((state) => state.stop);
  const zoomTo = useAudioStore((state) => state.zoomTo);
  const duration = useTimelineDuration();
  const zoom = useUiStore((state) => state.zoom);
  const isReady = status === 'ready';

  return (
    <div className="flex h-12 shrink-0 items-center gap-2 border-b border-line bg-panel/50 px-3">
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="btn btn-primary px-2.5"
          onClick={() => {
            if (isPlaying) pause();
            else void play();
          }}
          disabled={!isReady}
          title="Play / Pause (Shift+Space)"
          aria-label={isPlaying ? 'Pause' : 'Play'}
        >
          {status === 'loading' ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : isPlaying ? (
            <Pause className="size-4" />
          ) : (
            <Play className="size-4" />
          )}
        </button>
        <button
          type="button"
          className="btn px-2.5"
          onClick={stop}
          disabled={!isReady}
          title="Stop and rewind"
          aria-label="Stop"
        >
          <Square className="size-3.5" />
        </button>
      </div>

      <div className="ml-1 flex items-baseline gap-1 font-mono text-sm tabular-nums">
        <span className="text-ink" data-testid="current-time">
          {formatTimecode(currentTime)}
        </span>
        <span className="text-muted">/</span>
        <span className="text-muted">{formatTimecode(duration)}</span>
      </div>

      <div className="ml-auto flex items-center gap-1.5">
        <span className="mr-1 hidden text-[10px] uppercase tracking-[0.14em] text-muted sm:inline">
          Zoom
        </span>
        <ZoomOut className="size-3.5 text-muted" aria-hidden="true" />
        <input
          type="range"
          min={MIN_ZOOM}
          max={MAX_ZOOM}
          step={1}
          value={Math.round(zoom)}
          onChange={(event) => zoomTo(Number(event.target.value))}
          className="h-1 w-32 cursor-pointer accent-accent sm:w-40"
          aria-label="Timeline zoom"
          title="Zoom (Ctrl+wheel over the timeline)"
        />
        <ZoomIn className="size-3.5 text-muted" aria-hidden="true" />
        <span className="w-12 text-right font-mono text-[10px] text-muted" title={`${Math.round(zoom)} px/s`}>
          {Math.round((zoom / DEFAULT_ZOOM) * 100)}%
        </span>
      </div>
    </div>
  );
}
