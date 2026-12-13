import { useState } from 'react';
import { useTimelineDuration } from '@/hooks/useTimelineDuration';
import { formatTimecode } from '@/lib/time';
import { useAudioStore } from '@/store/audioStore';

/**
 * Dedicated bottom scrubber. It stays usable while the song plays: the local
 * `scrub` value owns the thumb during a drag, so playback updates cannot fight
 * the pointer.
 */
export function SeekBar() {
  const currentTime = useAudioStore((state) => state.currentTime);
  const seek = useAudioStore((state) => state.seek);
  const duration = useTimelineDuration();
  const [scrub, setScrub] = useState<number | null>(null);

  const value = scrub ?? Math.min(currentTime, duration || 0);
  const percent = duration > 0 ? Math.min(100, Math.max(0, (value / duration) * 100)) : 0;
  const disabled = duration <= 0;

  const commit = (next: number): void => {
    setScrub(null);
    seek(next);
  };

  return (
    <div className="flex h-9 shrink-0 items-center gap-3 border-t border-line bg-panel/60 px-3">
      <span className="w-14 shrink-0 font-mono text-[11px] tabular-nums text-ink">
        {formatTimecode(value)}
      </span>
      <input
        data-testid="seekbar"
        type="range"
        min={0}
        max={Math.max(duration, 0.01)}
        step={0.01}
        value={value}
        disabled={disabled}
        aria-label="Seek through the song"
        title="Drag to seek"
        className="seekbar min-w-0 flex-1"
        style={{
          background: `linear-gradient(to right, var(--bp-accent) ${percent}%, var(--bp-line) ${percent}%)`,
        }}
        onPointerDown={(event) => setScrub(Number(event.currentTarget.value))}
        onChange={(event) => {
          const next = Number(event.target.value);
          setScrub(next);
          seek(next);
        }}
        onPointerUp={(event) => commit(Number(event.currentTarget.value))}
        onPointerCancel={(event) => commit(Number(event.currentTarget.value))}
        onKeyUp={(event) => commit(Number(event.currentTarget.value))}
        onBlur={() => {
          if (scrub !== null) commit(scrub);
        }}
      />
      <span className="w-14 shrink-0 text-right font-mono text-[11px] tabular-nums text-muted">
        {formatTimecode(duration)}
      </span>
    </div>
  );
}
