import { FolderOpen, Moon, Plus, Sun } from 'lucide-react';
import { SaveBadge } from '@/components/SaveBadge';
import { TagsMenu } from '@/components/editor/TagsMenu';
import { useProjectStore } from '@/store/projectStore';
import { useUiStore } from '@/store/uiStore';

export function AppHeader() {
  const project = useProjectStore((state) => state.project);
  const openFromDialog = useProjectStore((state) => state.openFromDialog);
  const loadStatus = useProjectStore((state) => state.loadStatus);
  const theme = useUiStore((state) => state.theme);
  const toggleTheme = useUiStore((state) => state.toggleTheme);
  const openModal = useUiStore((state) => state.openModal);
  const isOpening = loadStatus === 'loading';

  return (
    <header className="relative z-30 flex h-14 shrink-0 items-center gap-3 border-b border-line bg-panel/70 px-3 backdrop-blur-md">
      <img src="/beatprompt.svg" alt="" className="size-7 rounded-lg" />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold tracking-tight">BeatPrompt</p>
        <p className="hidden truncate text-[10px] text-muted sm:block">
          Song timeline → AI video prompt
        </p>
      </div>

      <div className="mx-1 h-6 w-px bg-line" />

      <button
        type="button"
        className="btn"
        onClick={() => void openFromDialog()}
        disabled={isOpening}
      >
        <FolderOpen className="size-4" />
        <span className="hidden sm:inline">{isOpening ? 'Opening…' : 'Open'}</span>
      </button>

      {project ? <TagsMenu /> : null}
      {project ? (
        <button
          type="button"
          className="btn px-2"
          onClick={() => openModal('custom-tag')}
          title="New custom tag"
          aria-label="New custom tag"
        >
          <Plus className="size-4" />
        </button>
      ) : null}

      {project ? (
        <span
          className="hidden max-w-[220px] truncate rounded-full border border-line bg-elevated px-2.5 py-1 font-mono text-[11px] text-muted md:inline"
          title={project.audio.path}
        >
          {project.name}
        </span>
      ) : null}

      <div className="ml-auto flex items-center gap-1.5">
        <SaveBadge />
        <button
          type="button"
          className="btn btn-ghost px-2"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </button>
      </div>
    </header>
  );
}
