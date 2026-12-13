import { describe, expect, it } from 'vitest';
import { escapeTableCell, formatNote, serializeProjectToMarkdown } from '@/lib/markdown';
import type { Project, Segment, Track } from '@/types/project';

const CREATED = '2026-01-01T00:00:00.000Z';

function segment(id: string, start: number, end: number, note?: string): Segment {
  return { id, start, end, ...(note ? { note } : {}), createdAt: CREATED, updatedAt: CREATED };
}

function track(id: string, name: string, color: string, segments: Segment[]): Track {
  return { id, tagId: `tag-${id}`, name, color, segments, createdAt: CREATED };
}

function demoProject(): Project {
  return {
    version: 1,
    name: 'demo_song',
    audio: { fileName: 'demo_song.mp3', path: 'F:\\music\\demo_song.mp3', duration: 204.5 },
    tracks: [
      track('t1', 'Camera Zoom', '#3b82f6', [segment('s1', 0, 4.2)]),
      track('t2', 'Lip-sync', '#ec4899', [segment('s2', 4.2, 15.8, 'sing "ah" | close-up')]),
      track('t3', 'Camera Pan', '#06b6d4', [segment('s3', 12, 14.5, 'pan from left\nto right')]),
    ],
    customTags: [],
    createdAt: CREATED,
    updatedAt: CREATED,
  };
}

describe('serializeProjectToMarkdown', () => {
  it('matches the documented export format', () => {
    const expected = [
      '# BeatPrompt Timeline: demo_song',
      '',
      '- **Audio File:** `demo_song.mp3`',
      '- **Duration:** `03:24.50`',
      '',
      '## Timeline Segments (Chronological)',
      '',
      '| Start | End | Duration | Tag | Notes / Prompt Cue |',
      '| :--- | :--- | :--- | :--- | :--- |',
      '| 00:00.00 | 00:04.20 | 4.20s | Camera Zoom | |',
      '| 00:04.20 | 00:15.80 | 11.60s | Lip-sync | sing "ah" \\| close-up |',
      '| 00:12.00 | 00:14.50 | 2.50s | Camera Pan | pan from left to right |',
      '',
      '## Raw Structured Data (For LLM Prompt Generation)',
      '',
      '- `[00:00.00 - 00:04.20]` **Camera Zoom**: (no notes)',
      '- `[00:04.20 - 00:15.80]` **Lip-sync**: sing "ah" | close-up',
      '- `[00:12.00 - 00:14.50]` **Camera Pan**: pan from left to right',
      '',
    ].join('\n');

    expect(serializeProjectToMarkdown(demoProject())).toBe(expected);
  });

  it('orders segments chronologically across tracks, breaking ties by end time', () => {
    const project: Project = {
      ...demoProject(),
      tracks: [
        track('a', 'Second Tag', '#3b82f6', [segment('late', 10, 20)]),
        track('b', 'First Tag', '#ec4899', [segment('early-long', 5, 9), segment('early-short', 5, 7)]),
      ],
    };
    const markdown = serializeProjectToMarkdown(project);
    const rows = markdown
      .split('\n')
      .filter((line) => line.startsWith('| 00:'));
    expect(rows.map((row) => row.split('|')[1]?.trim())).toEqual(['00:05.00', '00:05.00', '00:10.00']);
    expect(rows[0]).toContain('00:07.00');
    expect(rows[1]).toContain('00:09.00');
  });

  it('renders an empty timeline without a table', () => {
    const project: Project = {
      ...demoProject(),
      name: 'empty',
      audio: { fileName: 'empty.mp3', path: '', duration: 0 },
      tracks: [],
    };
    const markdown = serializeProjectToMarkdown(project);
    expect(markdown).toContain('_No segments annotated yet._');
    expect(markdown).not.toContain('| Start |');
    expect(markdown.endsWith('_No segments annotated yet._\n')).toBe(true);
  });
});

describe('escapeTableCell', () => {
  it('escapes pipes, backslashes and newlines', () => {
    expect(escapeTableCell('a | b\nc')).toBe('a \\| b c');
    expect(escapeTableCell('back\\slash')).toBe('back\\\\slash');
    expect(escapeTableCell('  padded   text  ')).toBe('padded text');
  });
});

describe('formatNote', () => {
  it('falls back to a placeholder and collapses whitespace', () => {
    expect(formatNote(undefined)).toBe('(no notes)');
    expect(formatNote('   ')).toBe('(no notes)');
    expect(formatNote('  sing\nloudly  ')).toBe('sing loudly');
  });
});
