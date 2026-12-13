import { describeError } from '@/lib/errors';
import { writeTextFileContents } from '@/lib/fs';
import { serializeProjectToMarkdown } from '@/lib/markdown';
import { projectToJson } from '@/lib/project';
import { useProjectStore } from '@/store/projectStore';
import type { Project, ProjectPaths } from '@/types/project';

/** Debounce window before pending timeline edits hit the disk. */
export const AUTO_SAVE_DELAY_MS = 500;

export interface AutoSaveHandle {
  /** Saves immediately, e.g. before closing the window. */
  flush: () => Promise<void>;
  dispose: () => void;
}

/**
 * Writes both sides of the persistence contract:
 * `<song>.beatprompt.json` (lossless reload) and `<song>.md` (AI-ready export).
 */
export async function saveProjectFiles(project: Project, paths: ProjectPaths): Promise<void> {
  const projectJson = projectToJson(project);
  const markdown = serializeProjectToMarkdown(project);
  await writeTextFileContents(paths.projectPath, projectJson);
  await writeTextFileContents(paths.markdownPath, markdown);
}

/**
 * Subscribes to project mutations and debounces writes to disk. Saves are
 * serialized so two rapid edits can never interleave their file writes.
 */
export function startAutoSave(delay = AUTO_SAVE_DELAY_MS): AutoSaveHandle {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let disposed = false;
  let inFlight: Promise<void> | null = null;
  let rerun = false;

  const clearTimer = (): void => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };

  const persist = async (): Promise<void> => {
    if (disposed) return;
    const { project, paths, markSaving, markSaved, markSaveFailed } = useProjectStore.getState();
    if (!project || !paths) return;
    if (inFlight) {
      rerun = true;
      await inFlight;
      return;
    }

    markSaving();
    const snapshot = project;
    const snapshotPaths = paths;
    inFlight = saveProjectFiles(snapshot, snapshotPaths)
      .then(() => markSaved(snapshot))
      .catch((error) => markSaveFailed(describeError(error)))
      .finally(() => {
        inFlight = null;
        if (rerun && !disposed) {
          rerun = false;
          schedule();
        }
      });
    await inFlight;
  };

  const schedule = (): void => {
    if (disposed) return;
    clearTimer();
    timer = setTimeout(() => {
      timer = null;
      void persist();
    }, delay);
  };

  const unsubscribe = useProjectStore.subscribe((state, previous) => {
    if (state.project && state.project !== previous.project) {
      schedule();
    }
  });

  return {
    flush: async () => {
      clearTimer();
      if (inFlight) await inFlight;
      if (disposed) return;
      await persist();
    },
    dispose: () => {
      disposed = true;
      clearTimer();
      unsubscribe();
    },
  };
}
