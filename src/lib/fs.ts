import { isTauri } from '@tauri-apps/api/core';
import { open } from '@tauri-apps/plugin-dialog';
import { exists, readFile, readTextFile, writeTextFile } from '@tauri-apps/plugin-fs';

export { isTauri };

const DESKTOP_ONLY_MESSAGE =
  'File access is only available in the BeatPrompt desktop window. Start it with `npm run desktop:dev`.';

export class DesktopOnlyError extends Error {
  constructor(message = DESKTOP_ONLY_MESSAGE) {
    super(message);
    this.name = 'DesktopOnlyError';
  }
}

function assertDesktop(): void {
  if (!isTauri()) throw new DesktopOnlyError();
}

/**
 * Native open dialog for an audio file or an existing `.beatprompt.json`.
 * Returns `null` when the user cancels.
 */
export async function pickAudioOrProjectFile(): Promise<string | null> {
  assertDesktop();
  const selected = await open({
    title: 'Open a song or a BeatPrompt project',
    multiple: false,
    directory: false,
    filters: [
      { name: 'Audio', extensions: ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'oga', 'opus', 'flac', 'aiff'] },
      { name: 'BeatPrompt project', extensions: ['json'] },
    ],
  });
  return typeof selected === 'string' ? selected : null;
}

export async function fileExists(path: string): Promise<boolean> {
  assertDesktop();
  return exists(path);
}

/** Reads a UTF-8 file, returning `null` when it does not exist yet. */
export async function readTextFileIfExists(path: string): Promise<string | null> {
  if (!(await fileExists(path))) return null;
  return readTextFile(path);
}

export async function readTextFileContents(path: string): Promise<string> {
  assertDesktop();
  return readTextFile(path);
}

export async function writeTextFileContents(path: string, contents: string): Promise<void> {
  assertDesktop();
  await writeTextFile(path, contents);
}

/** Best-effort MIME type for the audio containers the app accepts. */
export function audioMimeType(fileName: string): string {
  const extension = fileName.split('.').pop()?.toLowerCase() ?? '';
  switch (extension) {
    case 'wav':
      return 'audio/wav';
    case 'flac':
      return 'audio/flac';
    case 'ogg':
    case 'oga':
    case 'opus':
      return 'audio/ogg';
    case 'm4a':
    case 'aac':
      return 'audio/mp4';
    case 'aiff':
    case 'aif':
      return 'audio/aiff';
    default:
      return 'audio/mpeg';
  }
}

/**
 * Reads the audio file into a Blob. WaveSurfer can then decode it from memory,
 * which avoids relying on custom protocol range requests inside the WebView.
 */
export async function readAudioBlob(path: string, fileName: string): Promise<Blob> {
  assertDesktop();
  const bytes = await readFile(path);
  return new Blob([bytes], { type: audioMimeType(fileName) });
}
