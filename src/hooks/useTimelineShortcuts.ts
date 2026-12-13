import { useEffect } from 'react';
import { handleSpacebar } from '@/lib/annotation';
import { useProjectStore } from '@/store/projectStore';
import { useUiStore } from '@/store/uiStore';

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  return target.closest('input, textarea, select, [contenteditable="true"]') !== null;
}

/** Global transport / annotation shortcuts. Typing in inputs is never intercepted. */
export function useTimelineShortcuts(): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (isEditableTarget(event.target)) return;
      const ui = useUiStore.getState();
      if (ui.activeModal !== 'none') return;

      if (event.code === 'Space') {
        if (event.repeat) return;
        event.preventDefault();
        handleSpacebar(event.shiftKey);
        return;
      }

      if (event.key === 'Delete' || event.key === 'Backspace') {
        if (!ui.selectedSegmentId || !ui.selectedTrackId) return;
        event.preventDefault();
        useProjectStore.getState().removeSegment(ui.selectedTrackId, ui.selectedSegmentId);
        return;
      }

      if (event.key === 'Escape') {
        if (ui.pendingAnnotation) {
          ui.cancelAnnotation();
        } else {
          ui.clearSelection();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
