import { MIN_SEGMENT_SECONDS } from '@/lib/timeline';

export interface SegmentBounds {
  /** Track duration in seconds; `0` means "unknown", so only a lower bound applies. */
  duration: number;
  minDuration?: number;
}

export interface SegmentRange {
  start: number;
  end: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Resizes one edge of a segment while keeping it inside the track and enforcing
 * a minimum length. Used by the drag handles of segment blocks.
 */
export function resizeSegment(
  segment: SegmentRange,
  edge: 'start' | 'end',
  deltaSeconds: number,
  bounds: SegmentBounds,
): SegmentRange {
  const minDuration = bounds.minDuration ?? MIN_SEGMENT_SECONDS;
  const hasDuration = Number.isFinite(bounds.duration) && bounds.duration > 0;
  const maxEnd = hasDuration ? bounds.duration : Number.POSITIVE_INFINITY;
  const minLength = Math.min(minDuration, Math.max(0, maxEnd));

  if (edge === 'start') {
    const end = clamp(segment.end, 0, maxEnd);
    const start = clamp(segment.start + deltaSeconds, 0, Math.max(0, end - minLength));
    return { start, end };
  }

  const start = clamp(segment.start, 0, maxEnd);
  const end = clamp(segment.end + deltaSeconds, start + minLength, maxEnd);
  return { start, end: Math.max(start, end) };
}
