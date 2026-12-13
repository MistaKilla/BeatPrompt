import { describe, expect, it } from 'vitest';
import {
  clampTime,
  formatDurationLabel,
  formatRulerLabel,
  formatTimecode,
  parseTimecode,
} from '@/lib/time';

describe('formatTimecode', () => {
  it.each([
    [0, '00:00.00'],
    [4.2, '00:04.20'],
    [204.5, '03:24.50'],
    [59.999, '01:00.00'],
    [3661.07, '61:01.07'],
    [-3, '00:00.00'],
    [Number.NaN, '00:00.00'],
    [Number.POSITIVE_INFINITY, '00:00.00'],
  ])('formats %s as %s', (seconds, expected) => {
    expect(formatTimecode(seconds)).toBe(expected);
  });
});

describe('formatDurationLabel', () => {
  it.each([
    [4.2, '4.20s'],
    [0, '0.00s'],
    [-1, '0.00s'],
    [11.600000000000001, '11.60s'],
  ])('formats %s as %s', (seconds, expected) => {
    expect(formatDurationLabel(seconds)).toBe(expected);
  });
});

describe('clampTime', () => {
  it('clamps into the valid range', () => {
    expect(clampTime(-2)).toBe(0);
    expect(clampTime(5, 10)).toBe(5);
    expect(clampTime(25, 10)).toBe(10);
    expect(clampTime(Number.NaN)).toBe(0);
    expect(clampTime(3)).toBe(3);
  });
});

describe('parseTimecode', () => {
  it.each([
    ['00:04.20', 4.2],
    ['4.2', 4.2],
    ['00:04', 4],
    ['4,2', 4.2],
    ['1:02:03', 3723],
    [' 2:30.50 ', 150.5],
  ])('parses %s as %s seconds', (input, expected) => {
    expect(parseTimecode(input)).toBeCloseTo(expected, 6);
  });

  it.each(['', '  ', 'abc', '-1', '1:2:3:4', '1::2', 'NaN'])('rejects %s', (input) => {
    expect(parseTimecode(input)).toBeNull();
  });
});

describe('formatRulerLabel', () => {
  it('uses whole seconds for wide intervals', () => {
    expect(formatRulerLabel(64, 1)).toBe('1:04');
    expect(formatRulerLabel(0, 5)).toBe('0:00');
    expect(formatRulerLabel(59.999, 1)).toBe('1:00');
  });

  it('adds decimals for sub-second intervals', () => {
    expect(formatRulerLabel(4.25, 0.25)).toBe('0:04.25');
    expect(formatRulerLabel(4.5, 0.5)).toBe('0:04.5');
  });
});
