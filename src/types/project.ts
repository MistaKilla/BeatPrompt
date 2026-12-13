/**
 * Version of the on-disk `<song>.beatprompt.json` schema. Bump this (and add a
 * migration) whenever the persisted shape changes in a backwards-incompatible way.
 */
export const PROJECT_FILE_VERSION = 1 as const;

/** Suffix of the lossless project file that lives next to the audio file. */
export const PROJECT_FILE_SUFFIX = '.beatprompt.json';

/** Suffix of the human-readable / LLM-ready export that lives next to the audio file. */
export const MARKDOWN_SUFFIX = '.md';

export interface TagPreset {
  id: string;
  name: string;
  /** Hex color (`#rrggbb`) used for the track lane and its segment blocks. */
  color: string;
  /** Built-in tags ship with the app and cannot be removed from the tag list. */
  builtin?: boolean;
}

export interface Segment {
  id: string;
  /** Start of the annotated interval, in seconds from the beginning of the audio. */
  start: number;
  /** End of the annotated interval, in seconds. Never smaller than `start`. */
  end: number;
  /** Optional human note / prompt cue attached to this interval. */
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Track {
  id: string;
  /** Id of the tag preset this track was created from. */
  tagId: string;
  name: string;
  color: string;
  segments: Segment[];
  createdAt: string;
}

export interface ProjectAudio {
  /** File name including extension, e.g. `my_song.mp3`. */
  fileName: string;
  /** Absolute path to the audio file as reported by the native dialog. */
  path: string;
  /** Duration in seconds; `0` until the audio engine reports the real value. */
  duration: number;
}

/** Everything that is persisted in `<song>.beatprompt.json`. */
export interface Project {
  version: typeof PROJECT_FILE_VERSION;
  /** Song name without extension. Also used as the `<song>.md` file name. */
  name: string;
  audio: ProjectAudio;
  /** Timeline lanes, in display order. */
  tracks: Track[];
  /** Custom tags created by the user, persisted with the project. */
  customTags: TagPreset[];
  createdAt: string;
  updatedAt: string;
}

/** Absolute paths derived from the audio file location. */
export interface ProjectPaths {
  audioPath: string;
  projectPath: string;
  markdownPath: string;
}

export interface SegmentPatch {
  start?: number;
  end?: number;
  note?: string;
}
