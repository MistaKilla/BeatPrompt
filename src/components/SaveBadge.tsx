import { Check, LoaderCircle, TriangleAlert } from 'lucide-react';
import { useProjectStore } from '@/store/projectStore';

/** Compact indicator of the debounced auto-save state. */
export function SaveBadge() {
  const project = useProjectStore((state) => state.project);
  const isDirty = useProjectStore((state) => state.isDirty);
  const saveStatus = useProjectStore((state) => state.saveStatus);
  const saveError = useProjectStore((state) => state.saveError);

  const base =
    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] whitespace-nowrap';

  if (!project) {
    return (
      <span className={`${base} border-line bg-elevated text-muted`} title="Changes are written to disk 500 ms after the last edit">
        Autosave on
      </span>
    );
  }

  if (saveError) {
    return (
      <span className={`${base} border-danger/40 bg-danger/10 text-danger`} title={saveError}>
        <TriangleAlert className="size-3.5" />
        Save failed
      </span>
    );
  }

  if (saveStatus === 'saving') {
    return (
      <span className={`${base} border-line bg-elevated text-muted`}>
        <LoaderCircle className="size-3.5 animate-spin" />
        Saving…
      </span>
    );
  }

  if (isDirty) {
    return (
      <span className={`${base} border-line bg-elevated text-muted`}>
        <span className="size-1.5 rounded-full bg-accent" />
        Unsaved changes
      </span>
    );
  }

  if (saveStatus === 'saved') {
    return (
      <span className={`${base} border-success/30 bg-success/10 text-success`}>
        <Check className="size-3.5" />
        Saved
      </span>
    );
  }

  return (
    <span className={`${base} border-line bg-elevated text-muted`} title="Changes are written to disk 500 ms after the last edit">
      Autosave on
    </span>
  );
}
