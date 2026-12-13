import { useAudioStore } from '@/store/audioStore';
import { useUiStore } from '@/store/uiStore';

/** Vertical playhead; must live inside a lane/content element that is translated by `scrollLeft`. */
export function PlayheadLine() {
  const currentTime = useAudioStore((state) => state.currentTime);
  const zoom = useUiStore((state) => state.zoom);

  return (
    <div
      aria-hidden="true"
      data-playhead
      className="pointer-events-none absolute inset-y-0 z-20 w-px bg-playhead/90"
      style={{ left: `${currentTime * zoom}px` }}
    />
  );
}
