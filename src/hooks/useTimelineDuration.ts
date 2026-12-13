import { useAudioStore } from '@/store/audioStore';
import { useProjectStore } from '@/store/projectStore';

/** Decoded duration when available, otherwise the duration persisted in the project. */
export function useTimelineDuration(): number {
  const audioDuration = useAudioStore((state) => state.duration);
  const projectDuration = useProjectStore((state) => state.project?.audio.duration ?? 0);
  return audioDuration > 0 ? audioDuration : projectDuration;
}
