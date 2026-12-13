import { create } from 'zustand';
import type WaveSurfer from 'wavesurfer.js';
import { clampZoom } from '@/lib/timeline';
import { clampTime } from '@/lib/time';
import { useUiStore } from '@/store/uiStore';

export type AudioStatus = 'idle' | 'loading' | 'ready' | 'error';

interface AudioState {
  waveSurfer: WaveSurfer | null;
  status: AudioStatus;
  error: string | null;
  isPlaying: boolean;
  /** Playhead position in seconds. */
  currentTime: number;
  /** Decoded duration in seconds, mirrored into the project file. */
  duration: number;
  /** Horizontal scroll offset of the waveform viewport, in pixels. */
  scrollLeft: number;
  setWaveSurfer: (waveSurfer: WaveSurfer | null) => void;
  setStatus: (status: AudioStatus) => void;
  setError: (error: string | null) => void;
  setPlaying: (isPlaying: boolean) => void;
  setCurrentTime: (currentTime: number) => void;
  setDuration: (duration: number) => void;
  setScrollLeft: (scrollLeft: number) => void;
  play: () => Promise<void>;
  pause: () => void;
  togglePlayback: () => void;
  stop: () => void;
  seek: (time: number) => void;
  /**
   * Zooms the waveform and keeps `anchorOffsetPx` (a point inside the viewport)
   * on the same audio time. Without an anchor the playhead is kept in place
   * when visible, otherwise the viewport centre is used.
   */
  zoomTo: (nextZoom: number, anchorOffsetPx?: number) => void;
  reset: () => void;
}

export const useAudioStore = create<AudioState>()((set, get) => ({
  waveSurfer: null,
  status: 'idle',
  error: null,
  isPlaying: false,
  currentTime: 0,
  duration: 0,
  scrollLeft: 0,

  setWaveSurfer: (waveSurfer) => {
    set({ waveSurfer });
  },
  setStatus: (status) => {
    set({ status });
  },
  setError: (error) => {
    set({ error, status: error ? 'error' : get().status });
  },
  setPlaying: (isPlaying) => {
    set({ isPlaying });
  },
  setCurrentTime: (currentTime) => {
    set({ currentTime: Math.max(0, currentTime) });
  },
  setDuration: (duration) => {
    set({ duration: Math.max(0, duration) });
  },
  setScrollLeft: (scrollLeft) => {
    set({ scrollLeft: Math.max(0, scrollLeft) });
  },

  play: async () => {
    const ws = get().waveSurfer;
    if (!ws) return;
    const duration = ws.getDuration();
    if (duration > 0 && ws.getCurrentTime() >= duration - 0.01) {
      ws.setTime(0);
    }
    await ws.play();
  },

  pause: () => {
    get().waveSurfer?.pause();
  },

  togglePlayback: () => {
    const ws = get().waveSurfer;
    if (!ws) return;
    if (ws.isPlaying()) {
      ws.pause();
    } else {
      void get().play();
    }
  },

  stop: () => {
    get().waveSurfer?.stop();
  },

  seek: (time) => {
    const ws = get().waveSurfer;
    if (!ws) return;
    const duration = ws.getDuration();
    const target = clampTime(time, duration || Number.POSITIVE_INFINITY);
    ws.setTime(target);
    set({ currentTime: target });

    const zoom = useUiStore.getState().zoom;
    const width = ws.getWidth();
    const scroll = ws.getScroll();
    const x = target * zoom;
    if (x < scroll + 24 || x > scroll + width - 24) {
      ws.setScroll(Math.max(0, x - width / 2));
      set({ scrollLeft: ws.getScroll() });
    }
  },

  zoomTo: (nextZoom, anchorOffsetPx) => {
    const ui = useUiStore.getState();
    const previousZoom = ui.zoom;
    const zoom = clampZoom(nextZoom);
    if (Math.abs(zoom - previousZoom) < 0.1) return;

    const ws = get().waveSurfer;
    if (ws) {
      const width = ws.getWidth();
      const scroll = ws.getScroll();
      const playheadPx = get().currentTime * previousZoom - scroll;
      const anchorOffset =
        anchorOffsetPx ?? (playheadPx >= 0 && playheadPx <= width ? playheadPx : width / 2);
      const anchorTime = (scroll + anchorOffset) / previousZoom;

      ws.zoom(zoom);
      ws.setScroll(Math.max(0, anchorTime * zoom - anchorOffset));
      set({ scrollLeft: ws.getScroll() });
    }

    ui.setZoom(zoom);
  },

  reset: () => {
    set({
      waveSurfer: null,
      status: 'idle',
      error: null,
      isPlaying: false,
      currentTime: 0,
      duration: 0,
      scrollLeft: 0,
    });
  },
}));
