import { describe, expect, it } from 'vitest';
import {
  chooseTickInterval,
  clampScroll,
  clampZoom,
  generateTicks,
  pxToTime,
  timelineWidth,
  timeToPx,
} from '@/lib/timeline';

describe('zoom helpers', () => {
  it('clamps zoom to the supported range', () => {
    expect(clampZoom(1)).toBe(10);
    expect(clampZoom(2000)).toBe(600);
    expect(clampZoom(Number.NaN)).toBe(60);
    expect(clampZoom(120)).toBe(120);
  });

  it('converts between seconds and pixels both ways', () => {
    expect(timeToPx(12.5, 60)).toBe(750);
    expect(pxToTime(750, 60)).toBe(12.5);
    expect(pxToTime(750, 0)).toBe(0);
  });

  it('computes the scrollable timeline width', () => {
    expect(timelineWidth(200, 60)).toBe(12_000);
    expect(clampScroll(-50, 200, 60)).toBe(0);
    expect(clampScroll(9_999_999, 200, 60)).toBe(11_999);
  });
});

describe('ruler ticks', () => {
  it('keeps labels at least 72 px apart', () => {
    expect(chooseTickInterval(10)).toBe(10);
    expect(chooseTickInterval(60)).toBe(2);
    expect(chooseTickInterval(600)).toBe(0.25);
  });

  it('generates ticks without floating point drift', () => {
    expect(generateTicks(1, 0.1)).toEqual([0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]);
    expect(generateTicks(0, 1)).toEqual([]);
  });
});
