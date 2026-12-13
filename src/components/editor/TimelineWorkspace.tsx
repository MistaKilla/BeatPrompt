import { useEffect, useRef } from 'react';
import { MousePointerClick } from 'lucide-react';
import { TrackRow } from '@/components/timeline/TrackRow';
import { TimeRuler } from '@/components/timeline/TimeRuler';
import { WaveformPanel } from '@/components/timeline/WaveformPanel';
import { TRACK_HEADER_WIDTH } from '@/lib/timeline';
import { useAudioStore } from '@/store/audioStore';
import { useProjectStore } from '@/store/projectStore';
import { useUiStore } from '@/store/uiStore';

export function TimelineWorkspace() {
  const project = useProjectStore((state) => state.project);
  const rootRef = useRef<HTMLDivElement>(null);

  // Ctrl/Cmd + wheel zooms around the pointer; Shift + wheel pans horizontally.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const onWheel = (event: WheelEvent): void => {
      const audio = useAudioStore.getState();
      if (!audio.waveSurfer) return;

      const isZoom = event.ctrlKey || event.metaKey;
      // Trackpads and tilt wheels send horizontal deltas without Shift. Pan on
      // those anywhere in the workspace, not just over the waveform.
      const isHorizontalWheel = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (!isZoom && !event.shiftKey && !isHorizontalWheel) return;

      const rect = root.getBoundingClientRect();
      const offset = event.clientX - rect.left - TRACK_HEADER_WIDTH;
      const viewportWidth = Math.max(1, rect.width - TRACK_HEADER_WIDTH);

      if (isZoom) {
        event.preventDefault();
        if (offset < 0) return;
        const zoom = useUiStore.getState().zoom;
        const factor = Math.exp(-event.deltaY * 0.002);
        audio.zoomTo(zoom * factor, Math.min(Math.max(offset, 0), viewportWidth));
        return;
      }

      event.preventDefault();
      const delta = event.shiftKey ? event.deltaY + event.deltaX : event.deltaX;
      audio.waveSurfer.setScroll(audio.waveSurfer.getScroll() + delta);
    };

    root.addEventListener('wheel', onWheel, { passive: false });
    return () => root.removeEventListener('wheel', onWheel);
  }, []);

  if (!project) return null;

  return (
    <div ref={rootRef} className="flex h-full min-h-0 flex-col">
      <WaveformPanel />
      <TimeRuler />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {project.tracks.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-6 py-12 text-center text-xs text-muted">
            <MousePointerClick className="size-5 text-muted" />
            No tag tracks yet. Add one from the Tags menu above, then select it and press Space to
            mark a segment while the song plays.
          </div>
        ) : (
          project.tracks.map((track) => <TrackRow key={track.id} track={track} />)
        )}
        <div className="h-24" />
      </div>
    </div>
  );
}
