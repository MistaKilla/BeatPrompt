import { describe, expect, it } from 'vitest';
import { resolveSpaceAction, type SpaceActionInput } from '@/lib/shortcuts';

function input(overrides: Partial<SpaceActionInput> = {}): SpaceActionInput {
  return {
    shiftKey: false,
    selectedTrackId: 'track-1',
    pending: null,
    currentTime: 10,
    duration: 200,
    isPlaying: false,
    ...overrides,
  };
}

describe('resolveSpaceAction', () => {
  it('toggles playback without a selected track', () => {
    expect(resolveSpaceAction(input({ selectedTrackId: null }))).toEqual({ type: 'toggle-playback' });
  });

  it('toggles playback with Shift and ignores the selection', () => {
    expect(resolveSpaceAction(input({ shiftKey: true }))).toEqual({ type: 'toggle-playback' });
  });

  it('starts a segment and playback on the first press', () => {
    const action = resolveSpaceAction(input());
    expect(action).toEqual({
      type: 'start-segment',
      trackId: 'track-1',
      start: 10,
      seekTo: null,
      autoPlay: true,
    });
  });

  it('does not restart playback when it is already running', () => {
    const action = resolveSpaceAction(input({ isPlaying: true }));
    expect(action.type).toBe('start-segment');
    if (action.type === 'start-segment') expect(action.autoPlay).toBe(false);
  });

  it('rewinds when the playhead sits at the end of the song', () => {
    const action = resolveSpaceAction(input({ currentTime: 200 }));
    expect(action).toMatchObject({ type: 'start-segment', start: 0, seekTo: 0 });
  });

  it('closes a pending segment on the second press', () => {
    const action = resolveSpaceAction(
      input({ pending: { trackId: 'track-1', start: 5 }, currentTime: 12 }),
    );
    expect(action).toMatchObject({
      type: 'close-segment',
      trackId: 'track-1',
      start: 5,
      end: 12,
      commit: true,
    });
  });

  it('drops segments that would be too short', () => {
    const action = resolveSpaceAction(
      input({ pending: { trackId: 'track-1', start: 5 }, currentTime: 5.01 }),
    );
    expect(action).toMatchObject({ type: 'close-segment', commit: false });
  });

  it('closes a pending segment even if the selected track changed', () => {
    const action = resolveSpaceAction(
      input({
        selectedTrackId: 'track-2',
        pending: { trackId: 'track-1', start: 5 },
        currentTime: 9,
      }),
    );
    expect(action).toMatchObject({ type: 'close-segment', trackId: 'track-1', end: 9 });
  });
});
