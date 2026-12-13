import { create } from 'zustand';
import { applyTheme, persistTheme, readStoredTheme, type ThemeMode } from '@/lib/theme';
import { DEFAULT_ZOOM, clampZoom } from '@/lib/timeline';
import type { PendingAnnotation } from '@/lib/shortcuts';

export type { ThemeMode };

export type ModalKind = 'none' | 'tag-menu' | 'custom-tag';

interface UiState {
  theme: ThemeMode;
  /** The single selected tag track; `null` means Space controls playback. */
  selectedTrackId: string | null;
  selectedSegmentId: string | null;
  isPlaying: boolean;
  /** Playhead position in seconds, mirrored from the audio engine. */
  currentTime: number;
  /** Pixels per second. */
  zoom: number;
  activeModal: ModalKind;
  /** Segment currently being recorded with the two-step Spacebar flow. */
  pendingAnnotation: PendingAnnotation | null;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  selectTrack: (trackId: string | null) => void;
  selectSegment: (trackId: string | null, segmentId: string | null) => void;
  clearSelection: () => void;
  setPlaying: (isPlaying: boolean) => void;
  setCurrentTime: (currentTime: number) => void;
  setZoom: (zoom: number) => void;
  beginAnnotation: (trackId: string, start: number) => void;
  cancelAnnotation: () => void;
  openModal: (modal: ModalKind) => void;
  closeModal: () => void;
  resetForProject: () => void;
}

export const useUiStore = create<UiState>()((set, get) => ({
  theme: readStoredTheme(),
  selectedTrackId: null,
  selectedSegmentId: null,
  isPlaying: false,
  currentTime: 0,
  zoom: DEFAULT_ZOOM,
  activeModal: 'none',
  pendingAnnotation: null,

  setTheme: (theme) => {
    applyTheme(theme);
    persistTheme(theme);
    set({ theme });
  },
  toggleTheme: () => {
    get().setTheme(get().theme === 'dark' ? 'light' : 'dark');
  },
  selectTrack: (trackId) => {
    set({ selectedTrackId: trackId, selectedSegmentId: null });
  },
  selectSegment: (trackId, segmentId) => {
    set({ selectedTrackId: trackId, selectedSegmentId: segmentId });
  },
  clearSelection: () => {
    set({ selectedTrackId: null, selectedSegmentId: null });
  },
  setPlaying: (isPlaying) => {
    set({ isPlaying });
  },
  setCurrentTime: (currentTime) => {
    set({ currentTime: Math.max(0, currentTime) });
  },
  setZoom: (zoom) => {
    set({ zoom: clampZoom(zoom) });
  },
  beginAnnotation: (trackId, start) => {
    set({ pendingAnnotation: { trackId, start: Math.max(0, start) } });
  },
  cancelAnnotation: () => {
    set({ pendingAnnotation: null });
  },
  openModal: (modal) => {
    set({ activeModal: modal });
  },
  closeModal: () => {
    set({ activeModal: 'none' });
  },
  resetForProject: () => {
    set({
      selectedTrackId: null,
      selectedSegmentId: null,
      isPlaying: false,
      currentTime: 0,
      zoom: DEFAULT_ZOOM,
      activeModal: 'none',
      pendingAnnotation: null,
    });
  },
}));
