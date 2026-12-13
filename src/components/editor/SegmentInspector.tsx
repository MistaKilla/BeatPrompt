import { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { MIN_SEGMENT_SECONDS } from '@/lib/timeline';
import { formatDurationLabel, formatTimecode, parseTimecode } from '@/lib/time';
import { useProjectStore } from '@/store/projectStore';
import { useUiStore } from '@/store/uiStore';

export function SegmentInspector() {
  const project = useProjectStore((state) => state.project);
  const updateSegment = useProjectStore((state) => state.updateSegment);
  const removeSegment = useProjectStore((state) => state.removeSegment);
  const selectedTrackId = useUiStore((state) => state.selectedTrackId);
  const selectedSegmentId = useUiStore((state) => state.selectedSegmentId);
  const clearSelection = useUiStore((state) => state.clearSelection);

  const track = project?.tracks.find((item) => item.id === selectedTrackId) ?? null;
  const segment = track?.segments.find((item) => item.id === selectedSegmentId) ?? null;

  const [note, setNote] = useState('');
  const [startText, setStartText] = useState('');
  const [endText, setEndText] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!segment) return;
    setNote(segment.note ?? '');
    setStartText(formatTimecode(segment.start));
    setEndText(formatTimecode(segment.end));
    setError(null);
  }, [segment, segment?.start, segment?.end, segment?.note]);

  if (!project || !track || !segment) return null;

  const duration = project.audio.duration;
  const minLength = MIN_SEGMENT_SECONDS;

  const commitNote = (): void => {
    if (note.trim() === (segment.note ?? '')) return;
    updateSegment(track.id, segment.id, { note });
  };

  const commitBoundary = (field: 'start' | 'end'): void => {
    const parsed = parseTimecode(field === 'start' ? startText : endText);
    if (parsed === null) {
      setError('Use mm:ss.cc, mm:ss or plain seconds.');
      setStartText(formatTimecode(segment.start));
      setEndText(formatTimecode(segment.end));
      return;
    }
    if (field === 'start') {
      const upper = Math.max(0, segment.end - minLength);
      const start = Math.min(Math.max(parsed, 0), upper);
      updateSegment(track.id, segment.id, { start });
    } else {
      const lower = segment.start + minLength;
      const upper = duration > 0 ? Math.max(lower, duration) : Number.POSITIVE_INFINITY;
      const end = Math.min(Math.max(parsed, lower), upper);
      updateSegment(track.id, segment.id, { end });
    }
    setError(null);
  };

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-t border-line bg-panel px-3 py-2">
      <div className="flex min-w-0 items-center gap-2">
        <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: track.color }} />
        <div className="min-w-0">
          <p className="truncate text-xs font-medium">{track.name}</p>
          <p className="text-[10px] text-muted">
            Segment · {formatDurationLabel(segment.end - segment.start)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <label className="text-[10px] text-muted" htmlFor="segment-start">
          Start
        </label>
        <input
          id="segment-start"
          className="input w-24"
          value={startText}
          inputMode="decimal"
          onChange={(event) => setStartText(event.target.value)}
          onBlur={() => commitBoundary('start')}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
            if (event.key === 'Escape') {
              setStartText(formatTimecode(segment.start));
              event.currentTarget.blur();
            }
          }}
        />
        <label className="text-[10px] text-muted" htmlFor="segment-end">
          End
        </label>
        <input
          id="segment-end"
          className="input w-24"
          value={endText}
          inputMode="decimal"
          onChange={(event) => setEndText(event.target.value)}
          onBlur={() => commitBoundary('end')}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
            if (event.key === 'Escape') {
              setEndText(formatTimecode(segment.end));
              event.currentTarget.blur();
            }
          }}
        />
      </div>

      <label className="flex min-w-[160px] flex-1 items-center gap-2">
        <span className="shrink-0 text-[10px] text-muted">Note</span>
        <input
          className="input min-w-0 flex-1"
          value={note}
          maxLength={500}
          placeholder="Prompt cue for this interval…"
          onChange={(event) => setNote(event.target.value)}
          onBlur={commitNote}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
            if (event.key === 'Escape') {
              setNote(segment.note ?? '');
              event.currentTarget.blur();
            }
          }}
        />
      </label>

      {error ? <p className="text-[10px] text-danger">{error}</p> : null}

      <div className="ml-auto flex items-center gap-1">
        <button
          type="button"
          className="rounded-lg p-1.5 text-muted transition-colors hover:bg-elevated hover:text-danger"
          onClick={() => removeSegment(track.id, segment.id)}
          title="Delete segment (Del)"
          aria-label="Delete segment"
        >
          <Trash2 className="size-3.5" />
        </button>
        <button
          type="button"
          className="rounded-lg p-1.5 text-muted transition-colors hover:bg-elevated hover:text-ink"
          onClick={clearSelection}
          title="Close inspector (Esc)"
          aria-label="Close inspector"
        >
          <X className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
