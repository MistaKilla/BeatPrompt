import { create } from 'zustand';
import { describeError } from '@/lib/errors';
import { createId } from '@/lib/id';
import {
  fileExists,
  isTauri,
  pickAudioOrProjectFile,
  readTextFileContents,
  readTextFileIfExists,
} from '@/lib/fs';
import {
  availableTags,
  buildProjectPaths,
  createProjectFromAudio,
  createSegment,
  createTrack,
  fileNameWithoutExtension,
  isProjectFile,
  parseProjectFile,
  resolveSiblingAudioPath,
  splitFilePath,
  touchProject,
} from '@/lib/project';
import { useUiStore } from '@/store/uiStore';
import type { Project, ProjectPaths, Segment, SegmentPatch, TagPreset, Track } from '@/types/project';

export type LoadStatus = 'empty' | 'loading' | 'ready' | 'error';
export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

interface ProjectState {
  project: Project | null;
  paths: ProjectPaths | null;
  loadStatus: LoadStatus;
  /** Fatal open/parse error shown to the user. */
  error: string | null;
  isDirty: boolean;
  saveStatus: SaveStatus;
  saveError: string | null;
  lastSavedAt: number | null;

  openFromDialog: () => Promise<void>;
  openAudioAtPath: (audioPath: string) => Promise<void>;
  openProjectAtPath: (projectPath: string) => Promise<void>;
  closeProject: () => void;
  clearError: () => void;

  setAudioDuration: (duration: number) => void;
  addTrackFromTag: (tag: TagPreset) => string | null;
  addCustomTag: (name: string, color: string) => string | null;
  removeTrack: (trackId: string) => void;
  addSegment: (trackId: string, start: number, end: number) => string | null;
  updateSegment: (trackId: string, segmentId: string, patch: SegmentPatch) => void;
  removeSegment: (trackId: string, segmentId: string) => void;

  markSaving: () => void;
  markSaved: (savedProject: Project) => void;
  markSaveFailed: (message: string) => void;
}

const nowIso = (): string => new Date().toISOString();

function replaceTrack(project: Project, trackId: string, update: (track: Track) => Track): Project {
  return {
    ...project,
    tracks: project.tracks.map((track) => (track.id === trackId ? update(track) : track)),
  };
}

function sortSegments(segments: Segment[]): Segment[] {
  return [...segments].sort((a, b) => a.start - b.start || a.end - b.end);
}

export const useProjectStore = create<ProjectState>()((set, get) => {
  const hydrate = (project: Project, paths: ProjectPaths): void => {
    set({
      project,
      paths,
      loadStatus: 'ready',
      error: null,
      isDirty: false,
      saveStatus: 'idle',
      saveError: null,
      lastSavedAt: null,
    });
    useUiStore.getState().resetForProject();
  };

  const mutate = (update: (project: Project) => Project): void => {
    const current = get().project;
    if (!current) return;
    set({ project: touchProject(update(current)), isDirty: true });
  };

  const failOpen = (what: string, error: unknown): void => {
    set({ loadStatus: 'error', error: `Could not open ${what}: ${describeError(error)}` });
  };

  return {
    project: null,
    paths: null,
    loadStatus: 'empty',
    error: null,
    isDirty: false,
    saveStatus: 'idle',
    saveError: null,
    lastSavedAt: null,

    openFromDialog: async () => {
      if (!isTauri()) {
        set({
          loadStatus: 'error',
          error: 'File access is only available in the BeatPrompt desktop window. Start it with `npm run desktop:dev`.',
        });
        return;
      }
      try {
        const path = await pickAudioOrProjectFile();
        if (!path) return;
        set({ error: null });
        if (isProjectFile(path)) {
          await get().openProjectAtPath(path);
        } else {
          await get().openAudioAtPath(path);
        }
      } catch (error) {
        failOpen('file', error);
      }
    },

    openAudioAtPath: async (audioPath) => {
      const paths = buildProjectPaths(audioPath);
      set({ loadStatus: 'loading', error: null, saveError: null });
      try {
        const existing = await readTextFileIfExists(paths.projectPath);
        if (existing === null) {
          hydrate(createProjectFromAudio(audioPath), paths);
          return;
        }
        const parsed = parseProjectFile(existing);
        const { fileName } = splitFilePath(audioPath);
        // Re-opening the audio file wins over stale paths stored in the project.
        const project: Project = {
          ...parsed,
          name: fileNameWithoutExtension(fileName),
          audio: { ...parsed.audio, fileName, path: audioPath },
        };
        hydrate(project, paths);
      } catch (error) {
        failOpen(`“${paths.audioPath}”`, error);
      }
    },

    openProjectAtPath: async (projectPath) => {
      set({ loadStatus: 'loading', error: null, saveError: null });
      try {
        const raw = await readTextFileContents(projectPath);
        const parsed = parseProjectFile(raw);
        const siblingAudioPath = resolveSiblingAudioPath(projectPath, parsed);
        const audioPath =
          (await fileExists(siblingAudioPath)) || !parsed.audio.path ? siblingAudioPath : parsed.audio.path;
        const project: Project = { ...parsed, audio: { ...parsed.audio, path: audioPath } };
        hydrate(project, {
          audioPath,
          projectPath,
          markdownPath: buildProjectPaths(audioPath).markdownPath,
        });
      } catch (error) {
        failOpen(`“${projectPath}”`, error);
      }
    },

    closeProject: () => {
      set({
        project: null,
        paths: null,
        loadStatus: 'empty',
        error: null,
        isDirty: false,
        saveStatus: 'idle',
        saveError: null,
        lastSavedAt: null,
      });
      useUiStore.getState().resetForProject();
    },

    clearError: () => {
      set({ error: null, loadStatus: get().project ? 'ready' : 'empty' });
    },

    setAudioDuration: (duration) => {
      const project = get().project;
      if (!project || !Number.isFinite(duration) || duration <= 0) return;
      if (Math.abs(project.audio.duration - duration) < 0.01) return;
      mutate((current) => ({ ...current, audio: { ...current.audio, duration } }));
    },

    addTrackFromTag: (tag) => {
      if (!get().project) return null;
      const track = createTrack(tag);
      mutate((project) => ({ ...project, tracks: [...project.tracks, track] }));
      useUiStore.getState().selectTrack(track.id);
      return track.id;
    },

    addCustomTag: (name, color) => {
      const project = get().project;
      if (!project) return null;
      const trimmed = name.trim();
      if (!trimmed) return null;
      const duplicate = availableTags(project).some(
        (tag) => tag.name.trim().toLowerCase() === trimmed.toLowerCase(),
      );
      if (duplicate) return null;
      const tag: TagPreset = { id: createId('tag'), name: trimmed, color, builtin: false };
      const track = createTrack(tag);
      mutate((current) => ({
        ...current,
        customTags: [...current.customTags, tag],
        tracks: [...current.tracks, track],
      }));
      useUiStore.getState().selectTrack(track.id);
      return track.id;
    },

    removeTrack: (trackId) => {
      mutate((project) => ({ ...project, tracks: project.tracks.filter((track) => track.id !== trackId) }));
      const ui = useUiStore.getState();
      if (ui.pendingAnnotation?.trackId === trackId) {
        ui.cancelAnnotation();
      }
      if (ui.selectedTrackId === trackId) {
        ui.clearSelection();
      }
    },

    addSegment: (trackId, start, end) => {
      const project = get().project;
      if (!project || !(end > start)) return null;
      const segment = createSegment(start, end);
      mutate((current) =>
        replaceTrack(current, trackId, (track) => ({
          ...track,
          segments: sortSegments([...track.segments, segment]),
        })),
      );
      return segment.id;
    },

    updateSegment: (trackId, segmentId, patch) => {
      mutate((project) =>
        replaceTrack(project, trackId, (track) => ({
          ...track,
          segments: sortSegments(
            track.segments.map((segment) => {
              if (segment.id !== segmentId) return segment;
              const start = patch.start !== undefined ? Math.max(0, patch.start) : segment.start;
              const end = patch.end !== undefined ? Math.max(start, patch.end) : Math.max(start, segment.end);
              const next: Segment = { ...segment, start, end, updatedAt: nowIso() };
              if (patch.note !== undefined) {
                const note = patch.note.trim();
                if (note) next.note = note;
                else delete next.note;
              }
              return next;
            }),
          ),
        })),
      );
    },

    removeSegment: (trackId, segmentId) => {
      mutate((project) =>
        replaceTrack(project, trackId, (track) => ({
          ...track,
          segments: track.segments.filter((segment) => segment.id !== segmentId),
        })),
      );
      const ui = useUiStore.getState();
      if (ui.selectedSegmentId === segmentId) {
        ui.selectSegment(trackId, null);
      }
    },

    markSaving: () => {
      set({ saveStatus: 'saving', saveError: null });
    },

    markSaved: (savedProject) => {
      set((state) => ({
        saveStatus: state.project === savedProject ? 'saved' : 'idle',
        saveError: null,
        lastSavedAt: Date.now(),
        isDirty: state.project !== savedProject,
      }));
    },

    markSaveFailed: (message) => {
      set({ saveStatus: 'error', saveError: message });
    },
  };
});
