/** Clamps a time value into `[0, duration]` while tolerating `NaN`/`Infinity`. */
export function clampTime(value: number, duration = Number.POSITIVE_INFINITY): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(Math.max(value, 0), Math.max(duration, 0));
}

function pad(value: number, length: number): string {
  return String(value).padStart(length, '0');
}

/**
 * Formats seconds as `MM:SS.cc` (hundredths), the timecode used in the UI and
 * in the Markdown export, e.g. `03:24.50`.
 */
export function formatTimecode(seconds: number): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  const totalHundredths = Math.round(safe * 100);
  const hundredths = totalHundredths % 100;
  const totalSeconds = Math.floor(totalHundredths / 100);
  const minutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = totalSeconds % 60;
  return `${pad(minutes, 2)}:${pad(remainingSeconds, 2)}.${pad(hundredths, 2)}`;
}

/** Formats a segment length for the Markdown duration column, e.g. `4.20s`. */
export function formatDurationLabel(seconds: number): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  return `${safe.toFixed(2)}s`;
}

/**
 * Parses a user-typed timecode into seconds. Accepts `MM:SS.cc`, `MM:SS`,
 * `H:MM:SS`, plain seconds and comma decimals (`00:04,20`).
 * Returns `null` for anything that is not a valid non-negative time.
 */
export function parseTimecode(input: string): number | null {
  const normalized = input.trim().replace(',', '.');
  if (!normalized) return null;
  const parts = normalized.split(':');
  if (parts.length > 3) return null;

  let seconds = 0;
  for (const [index, part] of parts.entries()) {
    if (!part.trim()) return null;
    const value = Number(part);
    if (!Number.isFinite(value) || value < 0) return null;
    const scale = 60 ** (parts.length - 1 - index);
    seconds += value * scale;
  }
  return seconds;
}

/** Compact ruler label: `M:SS`, or `M:SS.d[d]` when the tick interval is sub-second. */
export function formatRulerLabel(seconds: number, interval: number): string {
  const safe = Number.isFinite(seconds) && seconds > 0 ? seconds : 0;
  const decimals = interval >= 1 ? 0 : interval < 0.5 ? 2 : 1;
  const factor = 10 ** decimals;
  const rounded = Math.round(safe * factor) / factor;
  const minutes = Math.floor(rounded / 60);
  const rest = rounded - minutes * 60;
  const padded = rest.toFixed(decimals).padStart(decimals > 0 ? decimals + 3 : 2, '0');
  return `${minutes}:${padded}`;
}
