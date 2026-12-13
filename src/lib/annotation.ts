import { MIN_SEGMENT_SECONDS } from '@/lib/timeline';
import { resolveSpaceAction } from '@/lib/shortcuts';
import { useAudioStore } from '@/store/audioStore';
import { useProjectStore } from '@/store/projectStore';
import { useUiStore } from '@/store/uiStore';

/**
 * Executes the two-step Spacebar annotation flow:
 * first press opens a segment at the playhead, second press closes it.
 */
export function handleSpacebar(shiftKey: boolean): void {
  const project = useProjectStore.getState().project;
  if (!project) return;

  const ui = useUiStore.getState();
  const audio = useAudioStore.getState();
  if (audio.status !== 'ready') return;
  const action = resolveSpaceAction({
    shiftKey,
    selectedTrackId: ui.selectedTrackId,
    pending: ui.pendingAnnotation,
    currentTime: audio.currentTime,
    duration: audio.duration || project.audio.duration,
    isPlaying: audio.isPlaying,
  });

  switch (action.type) {
    case 'toggle-playback':
      audio.togglePlayback();
      break;
    case 'start-segment':
      if (action.seekTo !== null) audio.seek(action.seekTo);
      ui.beginAnnotation(action.trackId, action.start);
      if (action.autoPlay) void audio.play();
      break;
    case 'close-segment':
      ui.cancelAnnotation();
      if (action.commit) {
        useProjectStore.getState().addSegment(action.trackId, action.start, action.end);
      }
      break;
  }
}

/** Closes a running annotation at the end of the song (called on `finish`). */
export function finishPendingAnnotation(end: number): void {
  const pending = useUiStore.getState().pendingAnnotation;
  if (!pending) return;
  useUiStore.getState().cancelAnnotation();
  if (end - pending.start >= MIN_SEGMENT_SECONDS) {
    useProjectStore.getState().addSegment(pending.trackId, pending.start, end);
  }
}
