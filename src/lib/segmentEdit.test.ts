import { describe, expect, it } from 'vitest';
import { resizeSegment } from '@/lib/segmentEdit';

const segment = { start: 10, end: 20 };

describe('resizeSegment', () => {
  it('moves the start edge within the track', () => {
    expect(resizeSegment(segment, 'start', 5, { duration: 60 })).toEqual({ start: 15, end: 20 });
    expect(resizeSegment(segment, 'start', -100, { duration: 60 })).toEqual({ start: 0, end: 20 });
  });

  it('moves the end edge within the track', () => {
    expect(resizeSegment(segment, 'end', 5, { duration: 60 })).toEqual({ start: 10, end: 25 });
    expect(resizeSegment(segment, 'end', 100, { duration: 60 })).toEqual({ start: 10, end: 60 });
  });

  it('enforces the minimum length on both edges', () => {
    expect(resizeSegment(segment, 'start', 100, { duration: 60, minDuration: 0.5 })).toEqual({
      start: 19.5,
      end: 20,
    });
    expect(resizeSegment(segment, 'end', -100, { duration: 60, minDuration: 0.5 })).toEqual({
      start: 10,
      end: 10.5,
    });
  });

  it('keeps the segment inside an unknown-length track', () => {
    expect(resizeSegment(segment, 'end', 1_000_000, { duration: 0 })).toEqual({
      start: 10,
      end: 1_000_020,
    });
  });
});
