import { FolderOpen, Music2 } from 'lucide-react';
import { useProjectStore } from '@/store/projectStore';

export function EmptyProjectState() {
  const openFromDialog = useProjectStore((state) => state.openFromDialog);
  const isOpening = useProjectStore((state) => state.loadStatus === 'loading');

  return (
    <div className="flex h-full items-center justify-center p-6">
      <section className="panel flex w-full max-w-xl flex-col items-center gap-5 px-6 py-14 text-center">
        <div className="flex size-16 items-center justify-center rounded-2xl border border-line bg-elevated text-accent">
          <Music2 className="size-7" />
        </div>
        <div className="space-y-2">
          <h1 className="text-lg font-semibold tracking-tight">Open a song to start annotating</h1>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-muted">
            BeatPrompt reads an MP3 or WAV, restores the matching{' '}
            <code className="font-mono text-[12px] text-ink/80">.beatprompt.json</code> when it
            exists, and writes both that project file and a Markdown timeline next to the audio.
          </p>
          <p className="mx-auto max-w-md text-xs leading-relaxed text-muted">
            Then pick a tag lane and press <span className="kbd">Space</span> twice while the song
            plays to mark a segment.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary px-4 py-2"
          onClick={() => void openFromDialog()}
          disabled={isOpening}
        >
          <FolderOpen className="size-4" />
          {isOpening ? 'Opening…' : 'Open audio or project'}
        </button>
        <p className="font-mono text-[10.5px] text-muted">
          .mp3 · .wav · .flac · .ogg · .beatprompt.json
        </p>
      </section>
    </div>
  );
}
