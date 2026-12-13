import { createId } from '@/lib/id';
import { DEFAULT_TAG_PRESETS } from '@/lib/tags';
import { describeError } from '@/lib/errors';
import {
  MARKDOWN_SUFFIX,
  PROJECT_FILE_SUFFIX,
  PROJECT_FILE_VERSION,
  type Project,
  type ProjectPaths,
  type Segment,
  type TagPreset,
  type Track,
} from '@/types/project';

const AUDIO_EXTENSION = /\.(mp3|wav|m4a|aac|ogg|oga|opus|flac|aiff?)$/i;
const PROJECT_EXTENSION = /\.beatprompt\.json$/i;
const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const FALLBACK_COLOR = '#3b82f6';

export class ProjectParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProjectParseError';
  }
}

export function isAudioFile(path: string): boolean {
  return AUDIO_EXTENSION.test(path);
}

export function isProjectFile(path: string): boolean {
  return PROJECT_EXTENSION.test(path);
}

/** Splits an absolute path into its directory and file name (both OS separators). */
export function splitFilePath(path: string): { dir: string; fileName: string } {
  const trimmed = path.trim().replace(/[\\/]+$/, '');
  const index = Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\'));
  if (index === -1) return { dir: '', fileName: trimmed };
  return { dir: trimmed.slice(0, index), fileName: trimmed.slice(index + 1) };
}

/** Joins a directory and a file name while preserving the platform separator. */
export function joinFilePath(dir: string, fileName: string): string {
  if (!dir) return fileName;
  if (/[\\/]$/.test(dir)) return `${dir}${fileName}`;
  return `${dir}${dir.includes('\\') ? '\\' : '/'}${fileName}`;
}

/** `C:\music\my.song.mp3` -> `my.song` */
export function fileNameWithoutExtension(fileName: string): string {
  const dot = fileName.lastIndexOf('.');
  return dot > 0 ? fileName.slice(0, dot) : fileName;
}

/** Derives `<song>.beatprompt.json` and `<song>.md` from the audio path. */
export function buildProjectPaths(audioPath: string): ProjectPaths {
  const { dir, fileName } = splitFilePath(audioPath);
  const name = fileNameWithoutExtension(fileName);
  return {
    audioPath,
    projectPath: joinFilePath(dir, `${name}${PROJECT_FILE_SUFFIX}`),
    markdownPath: joinFilePath(dir, `${name}${MARKDOWN_SUFFIX}`),
  };
}

/** Audio file that sits next to an opened `.beatprompt.json` file. */
export function resolveSiblingAudioPath(projectPath: string, project: Project): string {
  const { dir } = splitFilePath(projectPath);
  return joinFilePath(dir, project.audio.fileName);
}

export function createTrack(tag: TagPreset, now = new Date().toISOString()): Track {
  return {
    id: createId('track'),
    tagId: tag.id,
    name: tag.name,
    color: normalizeColor(tag.color),
    segments: [],
    createdAt: now,
  };
}

export function createSegment(start: number, end: number, now = new Date().toISOString()): Segment {
  const safeStart = Math.max(0, start);
  return {
    id: createId('seg'),
    start: safeStart,
    end: Math.max(safeStart, end),
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Creates a brand-new project for an audio file. One track is created for every
 * built-in tag preset, matching the "default tag tracks" of the MVP spec.
 */
export function createProjectFromAudio(audioPath: string, duration = 0): Project {
  const now = new Date().toISOString();
  const { fileName } = splitFilePath(audioPath);
  return {
    version: PROJECT_FILE_VERSION,
    name: fileNameWithoutExtension(fileName),
    audio: { fileName, path: audioPath, duration: Math.max(0, duration) },
    tracks: DEFAULT_TAG_PRESETS.map((tag) => createTrack(tag, now)),
    customTags: [],
    createdAt: now,
    updatedAt: now,
  };
}

/** Marks a project as modified without mutating the original object. */
export function touchProject(project: Project, now = new Date().toISOString()): Project {
  return { ...project, updatedAt: now };
}

/** Built-in presets plus the custom tags stored in the project. */
export function availableTags(project: Project | null): TagPreset[] {
  return [...DEFAULT_TAG_PRESETS, ...(project?.customTags ?? [])];
}

export function projectToJson(project: Project): string {
  return `${JSON.stringify(project, null, 2)}\n`;
}

export function parseProjectFile(raw: string): Project {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch (error) {
    throw new ProjectParseError(`Project file is not valid JSON: ${describeError(error)}`);
  }
  return normalizeProject(data);
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function readString(record: Record<string, unknown>, key: string): string {
  const value = record[key];
  return typeof value === 'string' ? value.trim() : '';
}

function readFiniteNumber(record: Record<string, unknown>, key: string): number | null {
  const value = record[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function readIsoDate(record: Record<string, unknown>, key: string, fallback: string): string {
  const value = record[key];
  if (typeof value !== 'string') return fallback;
  const timestamp = Date.parse(value);
  return Number.isNaN(timestamp) ? fallback : new Date(timestamp).toISOString();
}

function normalizeColor(value: string): string {
  return HEX_COLOR.test(value) ? value.toLowerCase() : FALLBACK_COLOR;
}

function normalizeTag(value: unknown): TagPreset | null {
  const record = asRecord(value);
  if (!record) return null;
  const name = readString(record, 'name');
  if (!name) return null;
  return {
    id: readString(record, 'id') || createId('tag'),
    name,
    color: normalizeColor(readString(record, 'color')),
    builtin: record.builtin === true,
  };
}

function normalizeSegment(value: unknown, now: string): Segment | null {
  const record = asRecord(value);
  if (!record) return null;
  const rawStart = readFiniteNumber(record, 'start');
  if (rawStart === null) return null;
  const start = Math.max(0, rawStart);
  const rawEnd = readFiniteNumber(record, 'end');
  const end = Math.max(start, rawEnd ?? start);
  const note = readString(record, 'note');
  return {
    id: readString(record, 'id') || createId('seg'),
    start,
    end,
    ...(note ? { note } : {}),
    createdAt: readIsoDate(record, 'createdAt', now),
    updatedAt: readIsoDate(record, 'updatedAt', now),
  };
}

function normalizeTrack(value: unknown, index: number, now: string): Track | null {
  const record = asRecord(value);
  if (!record) return null;
  const name = readString(record, 'name') || `Track ${index + 1}`;
  const segments = Array.isArray(record.segments)
    ? record.segments
        .map((segment) => normalizeSegment(segment, now))
        .filter((segment): segment is Segment => segment !== null)
        .sort((a, b) => a.start - b.start || a.end - b.end)
    : [];
  return {
    id: readString(record, 'id') || createId('track'),
    tagId: readString(record, 'tagId') || `custom-${index + 1}`,
    name,
    color: normalizeColor(readString(record, 'color')),
    segments,
    createdAt: readIsoDate(record, 'createdAt', now),
  };
}

/** Validates and normalizes an unknown JSON value into a `Project`. */
export function normalizeProject(value: unknown): Project {
  const record = asRecord(value);
  if (!record) {
    throw new ProjectParseError('Project file must contain a JSON object.');
  }
  if (record.version !== PROJECT_FILE_VERSION) {
    throw new ProjectParseError(
      `Unsupported project version: ${String(record.version)}. Expected ${PROJECT_FILE_VERSION}.`,
    );
  }

  const now = new Date().toISOString();
  const audioRecord = asRecord(record.audio) ?? {};
  const fileName = readString(audioRecord, 'fileName');
  const projectName = readString(record, 'name') || fileNameWithoutExtension(fileName);
  if (!projectName) {
    throw new ProjectParseError('Project file is missing the song name and audio file name.');
  }
  if (!fileName) {
    throw new ProjectParseError('Project file is missing `audio.fileName`.');
  }

  const tracks = Array.isArray(record.tracks)
    ? record.tracks
        .map((track, index) => normalizeTrack(track, index, now))
        .filter((track): track is Track => track !== null)
    : [];
  const customTags = Array.isArray(record.customTags)
    ? record.customTags
        .map((tag) => normalizeTag(tag))
        .filter((tag): tag is TagPreset => tag !== null)
    : [];

  const duration = readFiniteNumber(audioRecord, 'duration');

  return {
    version: PROJECT_FILE_VERSION,
    name: projectName,
    audio: {
      fileName,
      path: readString(audioRecord, 'path'),
      duration: duration !== null && duration > 0 ? duration : 0,
    },
    tracks,
    customTags,
    createdAt: readIsoDate(record, 'createdAt', now),
    updatedAt: readIsoDate(record, 'updatedAt', now),
  };
}
