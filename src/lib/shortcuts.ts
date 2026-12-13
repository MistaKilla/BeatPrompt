import { MIN_SEGMENT_SECONDS } from '@/lib/timeline';

/** Transitional state while the user records a segment with Spacebar. */
export interface PendingAnnotation {
  trackId: string;
  start: number;
}

export interface SpaceActionInput {
  shiftKey: boolean;
  selectedTrackId: string | null;
  pending: PendingAnnotation | null;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
}

export type SpaceAction =
  | { type: 'toggle-playback' }
  | {
      type: 'start-segment';
      trackId: string;
      start: number;
      /** Set when playback has to rewind to 0 before starting. */
      seekTo: number | null;
      autoPlay: boolean;
    }
  | {
      type: 'close-segment';
      trackId: string;
      start: number;
      end: number;
      /** `false` when the segment was too short to keep. */
      commit: boolean;
    };

/**
 * Decides what Spacebar should do. Keeping this pure makes the two-step
 * annotation flow testable without a running audio engine.
 */
export function resolveSpaceAction(input: SpaceActionInput): SpaceAction {
  if (input.shiftKey || !input.selectedTrackId) {
    return { type: 'toggle-playback' };
  }

  const duration = Number.isFinite(input.duration) && input.duration > 0 ? input.duration : 0;
  const current = Math.max(0, Math.min(input.currentTime, duration || Number.POSITIVE_INFINITY));
  const pending = input.pending;

  if (pending) {
    const end = Math.max(current, pending.start);
    return {
      type: 'close-segment',
      trackId: pending.trackId,
      start: pending.start,
      end,
      commit: end - pending.start >= MIN_SEGMENT_SECONDS,
    };
  }

  const atEnd = duration > 0 && current >= duration - 0.02;
  return {
    type: 'start-segment',
    trackId: input.selectedTrackId,
    start: atEnd ? 0 : current,
    seekTo: atEnd ? 0 : null,
    autoPlay: !input.isPlaying,
  };
}
