import { formatDurationLabel, formatTimecode } from '@/lib/time';
import type { Project, Segment, Track } from '@/types/project';

export interface ChronologicalSegment {
  track: Track;
  segment: Segment;
}

/** Flattens all tracks into a single list ordered by start, end, then tag name. */
export function chronologicalSegments(project: Project): ChronologicalSegment[] {
  const rows: ChronologicalSegment[] = [];
  for (const track of project.tracks) {
    for (const segment of track.segments) {
      rows.push({ track, segment });
    }
  }
  return rows.sort(
    (a, b) =>
      a.segment.start - b.segment.start ||
      a.segment.end - b.segment.end ||
      a.track.name.localeCompare(b.track.name) ||
      a.segment.id.localeCompare(b.segment.id),
  );
}

export function segmentDuration(segment: Segment): number {
  return Math.max(0, segment.end - segment.start);
}

/** Escapes a value so it cannot break out of a Markdown table cell. */
export function escapeTableCell(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Collapses a note to a single line; empty notes become `(no notes)`. */
export function formatNote(note: string | undefined): string {
  const text = note?.replace(/\s+/g, ' ').trim() ?? '';
  return text || '(no notes)';
}

/**
 * Serializes a project into the BeatPrompt Markdown format.
 *
 * The output is deterministic for a given project (no timestamps), so it can be
 * safely diffed and regenerated on every auto-save.
 */
export function serializeProjectToMarkdown(project: Project): string {
  const rows = chronologicalSegments(project);
  const lines: string[] = [
    `# BeatPrompt Timeline: ${project.name}`,
    '',
    `- **Audio File:** \`${project.audio.fileName}\``,
    `- **Duration:** \`${formatTimecode(project.audio.duration)}\``,
    '',
    '## Timeline Segments (Chronological)',
    '',
  ];

  if (rows.length === 0) {
    lines.push('_No segments annotated yet._', '');
  } else {
    lines.push(
      '| Start | End | Duration | Tag | Notes / Prompt Cue |',
      '| :--- | :--- | :--- | :--- | :--- |',
    );
    for (const { track, segment } of rows) {
      const note = segment.note ? escapeTableCell(segment.note) : '';
      const noteCell = note ? `${note} ` : '';
      lines.push(
        `| ${formatTimecode(segment.start)} | ${formatTimecode(segment.end)} | ${formatDurationLabel(
          segmentDuration(segment),
        )} | ${escapeTableCell(track.name)} | ${noteCell}|`,
      );
    }
    lines.push('');
  }

  lines.push('## Raw Structured Data (For LLM Prompt Generation)', '');
  if (rows.length === 0) {
    lines.push('_No segments annotated yet._', '');
  } else {
    for (const { track, segment } of rows) {
      lines.push(
        `- \`[${formatTimecode(segment.start)} - ${formatTimecode(segment.end)}]\` **${
          track.name
        }**: ${formatNote(segment.note)}`,
      );
    }
    lines.push('');
  }

  return lines.join('\n');
}
