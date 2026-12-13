/** Zoom limits are shared by the waveform, the ruler and every tag lane. */
export const MIN_ZOOM = 10;
export const MAX_ZOOM = 600;
export const DEFAULT_ZOOM = 60;

/** Fixed width of the left track-header column, in CSS pixels. */
export const TRACK_HEADER_WIDTH = 180;

/** Shortest interval the annotation flow will commit, in seconds. */
export const MIN_SEGMENT_SECONDS = 0.05;

export function clampZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return DEFAULT_ZOOM;
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

export function timeToPx(time: number, zoom: number): number {
  return Math.max(0, time) * zoom;
}

export function pxToTime(px: number, zoom: number): number {
  return zoom > 0 ? Math.max(0, px) / zoom : 0;
}

export function timelineWidth(duration: number, zoom: number): number {
  return Math.max(0, duration) * zoom;
}

export function clampScroll(scrollLeft: number, duration: number, zoom: number): number {
  const max = Math.max(0, timelineWidth(duration, zoom) - 1);
  if (!Number.isFinite(scrollLeft)) return 0;
  return Math.min(Math.max(scrollLeft, 0), max);
}

/**
 * Picks a "nice" tick interval so labels stay at least `minSpacingPx` apart.
 */
export function chooseTickInterval(zoom: number, minSpacingPx = 72): number {
  const candidates = [0.1, 0.25, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1200];
  for (const candidate of candidates) {
    if (candidate * zoom >= minSpacingPx) return candidate;
  }
  return candidates[candidates.length - 1] ?? 1200;
}

/** All tick times in `[0, duration]` for the given interval. */
export function generateTicks(duration: number, interval: number): number[] {
  if (!Number.isFinite(duration) || duration <= 0 || interval <= 0) return [];
  const count = Math.floor(duration / interval);
  const ticks: number[] = [];
  for (let index = 0; index <= count; index += 1) {
    // Avoid float drift such as 0.30000000000000004.
    ticks.push(Math.round(index * interval * 1000) / 1000);
  }
  return ticks;
}
