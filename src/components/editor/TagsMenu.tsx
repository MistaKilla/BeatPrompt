import { useEffect, useRef } from 'react';
import { ChevronDown, Plus, Tag } from 'lucide-react';
import { availableTags } from '@/lib/project';
import { useProjectStore } from '@/store/projectStore';
import { useUiStore } from '@/store/uiStore';

export function TagsMenu() {
  const project = useProjectStore((state) => state.project);
  const addTrackFromTag = useProjectStore((state) => state.addTrackFromTag);
  const activeModal = useUiStore((state) => state.activeModal);
  const openModal = useUiStore((state) => state.openModal);
  const closeModal = useUiStore((state) => state.closeModal);
  const rootRef = useRef<HTMLDivElement>(null);
  const isOpen = activeModal === 'tag-menu' && project !== null;

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: PointerEvent): void => {
      if (!rootRef.current?.contains(event.target as Node)) closeModal();
    };
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') closeModal();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, closeModal]);

  if (!project) return null;

  const tags = availableTags(project);
  const lanesByTag = new Map<string, number>();
  for (const track of project.tracks) {
    lanesByTag.set(track.tagId, (lanesByTag.get(track.tagId) ?? 0) + 1);
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        className="btn"
        aria-expanded={isOpen}
        aria-haspopup="menu"
        onClick={() => (isOpen ? closeModal() : openModal('tag-menu'))}
      >
        <Tag className="size-4" />
        <span className="hidden sm:inline">Tags</span>
        <ChevronDown className="size-3.5 text-muted" />
      </button>

      {isOpen ? (
        <div
          role="menu"
          className="absolute top-full left-0 z-50 mt-2 w-64 rounded-xl border border-line bg-panel p-1.5 shadow-2xl shadow-black/50"
        >
          <p className="px-2 py-1.5 text-[10px] uppercase tracking-[0.14em] text-muted">
            Add tag track
          </p>
          <ul className="max-h-72 overflow-y-auto">
            {tags.map((tag) => {
              const laneCount = lanesByTag.get(tag.id) ?? 0;
              return (
                <li key={tag.id}>
                  <button
                    type="button"
                    role="menuitem"
                    className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition-colors hover:bg-elevated"
                    onClick={() => {
                      addTrackFromTag(tag);
                      closeModal();
                    }}
                  >
                    <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: tag.color }} />
                    <span className="min-w-0 flex-1 truncate">{tag.name}</span>
                    {laneCount > 0 ? (
                      <span className="shrink-0 text-[10px] text-muted">{laneCount}</span>
                    ) : null}
                    <Plus className="size-3 shrink-0 text-muted" />
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-1 border-t border-line pt-1">
            <button
              type="button"
              className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-medium text-accent transition-colors hover:bg-elevated"
              onClick={() => openModal('custom-tag')}
            >
              <Plus className="size-3.5" />
              Custom tag…
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
