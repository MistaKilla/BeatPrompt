import { useEffect, useRef } from 'react';
import { LoaderCircle, Music2, TriangleAlert } from 'lucide-react';
import WaveSurfer from 'wavesurfer.js';
import { finishPendingAnnotation } from '@/lib/annotation';
import { describeError } from '@/lib/errors';
import { readAudioBlob } from '@/lib/fs';
import { TRACK_HEADER_WIDTH } from '@/lib/timeline';
import { useAudioStore } from '@/store/audioStore';
import { useProjectStore } from '@/store/projectStore';
import { useUiStore } from '@/store/uiStore';

const WAVEFORM_HEIGHT = 104;

export function WaveformPanel() {
  const containerRef = useRef<HTMLDivElement>(null);
  const project = useProjectStore((state) => state.project);
  const status = useAudioStore((state) => state.status);
  const error = useAudioStore((state) => state.error);
  const audioPath = project?.audio.path ?? '';
  const audioFileName = project?.audio.fileName ?? '';

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !audioPath) return;

    const audio = useAudioStore.getState();
    audio.reset();

    const waveSurfer = WaveSurfer.create({
      container,
      height: WAVEFORM_HEIGHT,
      waveColor: '#3f3f46',
      progressColor: '#ec4899',
      cursorColor: '#fb7185',
      cursorWidth: 2,
      barWidth: 2,
      barGap: 1,
      barRadius: 1,
      normalize: true,
      minPxPerSec: useUiStore.getState().zoom,
      fillParent: false,
      hideScrollbar: true,
      autoScroll: true,
      autoCenter: false,
      interact: true,
      dragToSeek: true,
    });
    audio.setWaveSurfer(waveSurfer);
    audio.setStatus('loading');

    const unsubscribes = [
      waveSurfer.on('ready', (duration) => {
        const state = useAudioStore.getState();
        state.setStatus('ready');
        state.setDuration(duration);
        state.setCurrentTime(waveSurfer.getCurrentTime());
        state.setScrollLeft(waveSurfer.getScroll());
        useProjectStore.getState().setAudioDuration(duration);
      }),
      waveSurfer.on('timeupdate', (time) => {
        useAudioStore.getState().setCurrentTime(time);
      }),
      waveSurfer.on('play', () => {
        useAudioStore.getState().setPlaying(true);
      }),
      waveSurfer.on('pause', () => {
        useAudioStore.getState().setPlaying(false);
      }),
      waveSurfer.on('finish', () => {
        useAudioStore.getState().setPlaying(false);
        finishPendingAnnotation(useAudioStore.getState().duration);
      }),
      waveSurfer.on('scroll', () => {
        useAudioStore.getState().setScrollLeft(waveSurfer.getScroll());
      }),
      waveSurfer.on('error', (cause) => {
        useAudioStore.getState().setError(describeError(cause));
      }),
    ];

    void readAudioBlob(audioPath, audioFileName)
      .then((blob) => waveSurfer.loadBlob(blob))
      .catch((cause) => {
        useAudioStore.getState().setError(describeError(cause));
      });

    return () => {
      for (const unsubscribe of unsubscribes) unsubscribe();
      waveSurfer.destroy();
      useAudioStore.getState().reset();
    };
  }, [audioPath, audioFileName]);

  return (
    <div className="flex h-[132px] shrink-0 items-stretch border-b border-line bg-panel/40">
      <div
        className="flex shrink-0 flex-col justify-center gap-1 border-r border-line px-3"
        style={{ width: TRACK_HEADER_WIDTH }}
      >
        <span className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-muted">
          <Music2 className="size-3.5" />
          Audio
        </span>
        <p className="max-w-[150px] truncate text-xs text-ink" title={audioFileName}>
          {audioFileName || 'No file'}
        </p>
        <p className="text-[10px] text-muted">
          {status === 'ready' ? 'Waveform ready' : null}
          {status === 'loading' ? 'Decoding…' : null}
          {status === 'error' ? 'Load failed' : null}
          {status === 'idle' ? 'Waiting' : null}
        </p>
      </div>

      <div className="relative min-w-0 flex-1" title="Click or drag the waveform to seek">
        <div ref={containerRef} className="h-full w-full" data-testid="waveform" />

        {status === 'loading' ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-2 bg-app/70 text-xs text-muted">
            <LoaderCircle className="size-4 animate-spin" />
            Decoding audio…
          </div>
        ) : null}

        {error ? (
          <div className="absolute inset-0 flex items-center gap-2 bg-app/85 px-3 text-xs text-danger">
            <TriangleAlert className="size-4 shrink-0" />
            <span className="truncate" title={error}>
              {error}
            </span>
          </div>
        ) : null}
      </div>
    </div>
  );
}
