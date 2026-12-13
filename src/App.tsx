import { useEffect, useRef } from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { TriangleAlert, X } from 'lucide-react';
import { AppHeader } from '@/components/AppHeader';
import { EmptyProjectState } from '@/components/EmptyProjectState';
import { StatusBar } from '@/components/StatusBar';
import { CustomTagDialog } from '@/components/editor/CustomTagDialog';
import { SegmentInspector } from '@/components/editor/SegmentInspector';
import { SeekBar } from '@/components/editor/SeekBar';
import { TimelineWorkspace } from '@/components/editor/TimelineWorkspace';
import { TransportBar } from '@/components/editor/TransportBar';
import { useTimelineShortcuts } from '@/hooks/useTimelineShortcuts';
import { isTauri } from '@/lib/fs';
import { startAutoSave, type AutoSaveHandle } from '@/lib/persistence';
import { useProjectStore } from '@/store/projectStore';

export default function App() {
  const project = useProjectStore((state) => state.project);
  const error = useProjectStore((state) => state.error);
  const clearError = useProjectStore((state) => state.clearError);
  const autoSaveRef = useRef<AutoSaveHandle | null>(null);

  useTimelineShortcuts();

  // One debounced auto-save loop for the whole app (JSON + Markdown).
  useEffect(() => {
    const autoSave = startAutoSave();
    autoSaveRef.current = autoSave;
    return () => {
      autoSaveRef.current = null;
      autoSave.dispose();
    };
  }, []);

  // Flush pending edits before the native window goes away.
  useEffect(() => {
    if (!isTauri()) return;
    const appWindow = getCurrentWindow();
    let disposed = false;
    let unlisten: (() => void) | null = null;
    let closing = false;

    void appWindow
      .onCloseRequested(async (event) => {
        if (closing) return;
        closing = true;
        event.preventDefault();
        try {
          await autoSaveRef.current?.flush();
        } finally {
          await appWindow.destroy();
        }
      })
      .then((stopListening) => {
        if (disposed) stopListening();
        else unlisten = stopListening;
      })
      .catch(() => {
        // Window APIs are unavailable outside the desktop shell.
      });

    return () => {
      disposed = true;
      unlisten?.();
    };
  }, []);

  return (
    <div className="flex h-full flex-col">
      <AppHeader />
      {project ? <TransportBar /> : null}
      <main className="relative min-h-0 flex-1 overflow-hidden">
        {error ? (
          <div
            role="alert"
            className="absolute inset-x-2 top-2 z-40 flex items-start gap-3 rounded-xl border border-danger/40 bg-panel/95 px-3 py-2 text-sm text-danger shadow-xl"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
            <p className="min-w-0 flex-1">{error}</p>
            <button
              type="button"
              className="rounded-lg p-1 text-danger transition-colors hover:bg-danger/10"
              onClick={clearError}
              aria-label="Dismiss error"
            >
              <X className="size-4" />
            </button>
          </div>
        ) : null}

        {project ? (
          <TimelineWorkspace />
        ) : (
          <div className="h-full overflow-y-auto">
            <EmptyProjectState />
          </div>
        )}
      </main>
      {project ? <SegmentInspector /> : null}
      {project ? <SeekBar /> : null}
      <StatusBar />
      <CustomTagDialog />
    </div>
  );
}
