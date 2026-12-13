import { useProjectStore } from '@/store/projectStore';

export function StatusBar() {
  const paths = useProjectStore((state) => state.paths);
  const project = useProjectStore((state) => state.project);

  return (
    <footer className="flex h-9 shrink-0 items-center gap-3 border-t border-line bg-panel/70 px-4 text-[11px] text-muted">
      <span>BeatPrompt v{__APP_VERSION__}</span>
      <span aria-hidden="true">·</span>
      <span className="hidden sm:inline">Tauri v2 · React · Zustand · Tailwind</span>
      {project ? (
        <span className="ml-2 hidden items-center gap-1.5 lg:flex">
          <span className="kbd">Space</span> annotate
          <span className="kbd">Shift</span>+<span className="kbd">Space</span> play/pause
          <span className="kbd">Del</span> delete
        </span>
      ) : null}
      <span className="ml-auto min-w-0 truncate font-mono" title={paths?.projectPath}>
        {project && paths ? paths.projectPath : 'No project loaded'}
      </span>
    </footer>
  );
}
