import type { TagPreset } from '@/types/project';

/**
 * Out-of-the-box tags. A new project starts with one track per built-in tag so
 * the user can start marking cues immediately.
 */
export const DEFAULT_TAG_PRESETS: TagPreset[] = [
  { id: 'lip-sync', name: 'Lip-sync', color: '#ec4899', builtin: true },
  { id: 'camera-zoom', name: 'Camera Zoom', color: '#3b82f6', builtin: true },
  { id: 'camera-pan', name: 'Camera Pan', color: '#06b6d4', builtin: true },
  { id: 'scene-cut', name: 'Scene Cut', color: '#f59e0b', builtin: true },
  { id: 'action-motion', name: 'Action / Motion', color: '#10b981', builtin: true },
];

/** Palette offered when the user creates a custom tag. */
export const TAG_COLOR_SWATCHES = [
  '#ec4899',
  '#3b82f6',
  '#06b6d4',
  '#f59e0b',
  '#10b981',
  '#8b5cf6',
  '#ef4444',
  '#84cc16',
  '#f97316',
  '#14b8a6',
] as const;

/** Picks the first palette color that is not used by `existing` tags yet. */
export function nextTagColor(existing: readonly TagPreset[]): string {
  const used = new Set(existing.map((tag) => tag.color.toLowerCase()));
  return TAG_COLOR_SWATCHES.find((color) => !used.has(color.toLowerCase())) ?? TAG_COLOR_SWATCHES[0];
}
