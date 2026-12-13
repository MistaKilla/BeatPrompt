import { describe, expect, it } from 'vitest';
import {
  ProjectParseError,
  buildProjectPaths,
  createProjectFromAudio,
  fileNameWithoutExtension,
  isAudioFile,
  isProjectFile,
  normalizeProject,
  parseProjectFile,
  projectToJson,
} from '@/lib/project';
import type { Project } from '@/types/project';

describe('path helpers', () => {
  it('derives project and markdown paths on Windows', () => {
    expect(buildProjectPaths('C:\\Music\\My Song.mp3')).toEqual({
      audioPath: 'C:\\Music\\My Song.mp3',
      projectPath: 'C:\\Music\\My Song.beatprompt.json',
      markdownPath: 'C:\\Music\\My Song.md',
    });
  });

  it('derives project and markdown paths on POSIX', () => {
    expect(buildProjectPaths('/home/user/songs/take_01.wav')).toEqual({
      audioPath: '/home/user/songs/take_01.wav',
      projectPath: '/home/user/songs/take_01.beatprompt.json',
      markdownPath: '/home/user/songs/take_01.md',
    });
  });

  it('handles a file without a directory', () => {
    expect(buildProjectPaths('song.flac')).toEqual({
      audioPath: 'song.flac',
      projectPath: 'song.beatprompt.json',
      markdownPath: 'song.md',
    });
  });

  it('detects audio and project files', () => {
    expect(isAudioFile('track.MP3')).toBe(true);
    expect(isAudioFile('track.aiff')).toBe(true);
    expect(isAudioFile('track.txt')).toBe(false);
    expect(isProjectFile('track.beatprompt.json')).toBe(true);
    expect(isProjectFile('track.json')).toBe(false);
  });

  it('strips only the last extension', () => {
    expect(fileNameWithoutExtension('my.song.mp3')).toBe('my.song');
    expect(fileNameWithoutExtension('noext')).toBe('noext');
    expect(fileNameWithoutExtension('.hidden')).toBe('.hidden');
  });
});

describe('createProjectFromAudio', () => {
  it('builds a project with default tag tracks', () => {
    const project = createProjectFromAudio('F:\\songs\\demo.mp3');
    expect(project.name).toBe('demo');
    expect(project.audio.fileName).toBe('demo.mp3');
    expect(project.tracks).toHaveLength(5);
    expect(project.tracks[0]?.name).toBe('Lip-sync');
    expect(project.tracks[0]?.segments).toEqual([]);
    expect(project.customTags).toEqual([]);
  });
});

describe('normalizeProject', () => {
  it('round-trips a generated project through JSON', () => {
    const original = createProjectFromAudio('F:\\songs\\demo.mp3', 123.45);
    const parsed = parseProjectFile(projectToJson(original));
    expect(parsed.name).toBe(original.name);
    expect(parsed.audio.duration).toBe(123.45);
    expect(parsed.tracks.map((track) => track.name)).toEqual(original.tracks.map((track) => track.name));
    expect(projectToJson(parsed)).toBe(projectToJson(original));
  });

  it('falls back to the audio file name when the song name is missing', () => {
    const parsed = normalizeProject({
      version: 1,
      audio: { fileName: 'fallback.mp3', path: 'F:\\x\\fallback.mp3', duration: 10 },
      tracks: [],
    });
    expect(parsed.name).toBe('fallback');
  });

  it('repairs damaged segments and colors instead of failing', () => {
    const parsed = normalizeProject({
      version: 1,
      name: 'Repair',
      audio: { fileName: 'repair.mp3' },
      tracks: [
        {
          id: 'track-1',
          tagId: 'lip-sync',
          name: 'Lip-sync',
          color: 'not-a-color',
          segments: [
            { id: 'backwards', start: 5, end: 2 },
            { id: 'negative', start: -3, end: 1 },
            { id: 'broken', start: 'nope', end: 4 },
          ],
        },
      ],
    });
    const track = parsed.tracks[0];
    expect(track?.color).toBe('#3b82f6');
    expect(track?.segments).toHaveLength(2);
    expect(track?.segments[0]).toMatchObject({ start: 0, end: 1 });
    expect(track?.segments[1]).toMatchObject({ start: 5, end: 5 });
  });

  it('rejects unknown versions', () => {
    expect(() => normalizeProject({ version: 99 })).toThrow(ProjectParseError);
  });

  it('rejects invalid JSON', () => {
    expect(() => parseProjectFile('{ nope')).toThrow(ProjectParseError);
  });

  it('rejects a project without an audio file name', () => {
    expect(() => normalizeProject({ version: 1, name: 'x', audio: {}, tracks: [] })).toThrow(
      ProjectParseError,
    );
  });
});

describe('projectToJson', () => {
  it('ends with a single newline', () => {
    const project: Project = createProjectFromAudio('demo.wav');
    const json = projectToJson(project);
    expect(json.endsWith('}\n')).toBe(true);
    expect(json.endsWith('\n\n')).toBe(false);
  });
});
