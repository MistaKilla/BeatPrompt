import { useAudioStore } from '@/store/audioStore';
import { useUiStore } from '@/store/uiStore';

interface PendingSegmentProps {
  trackId: string;
  start: number;
  color: string;
}

/** Live-growing block shown while the user records an annotation. */
export function PendingSegment({ trackId, start, color }: PendingSegmentProps) {
  const currentTime = useAudioStore((state) => state.currentTime);
  const pending = useUiStore((state) => state.pendingAnnotation);
  const zoom = useUiStore((state) => state.zoom);

  if (!pending || pending.trackId !== trackId) return null;

  const end = Math.max(currentTime, start);
  return (
    <div
      className="pointer-events-none absolute inset-y-1.5 z-10 rounded-md border-2 border-dashed"
      style={{
        left: `${start * zoom}px`,
        width: `${Math.max(2, (end - start) * zoom)}px`,
        borderColor: color,
        backgroundColor: `${color}26`,
      }}
    >
      <span className="absolute top-1 left-1.5 rounded bg-black/40 px-1 font-mono text-[9px] text-white/90">
        REC
      </span>
    </div>
  );
}
