import { useEffect, useRef } from 'react';
import { BEAT_COUNT, clamp, MIN_BPM } from '../constants';

interface MetronomeOptions {
  isRunning: boolean;
  bpm: number;
  beatCount?: number;
  onBeat: (beatIndex: number, isAccent: boolean) => void;
}

/**
 * Drift-corrected metronome. A plain `setInterval` accumulates error at high
 * tempos, so every tick is scheduled against a `performance.now()` anchor.
 * If the tab was hidden and the clock falls far behind, the anchor resyncs
 * instead of firing a burst of catch-up beats.
 */
export function useMetronome({
  isRunning,
  bpm,
  beatCount = BEAT_COUNT,
  onBeat,
}: MetronomeOptions) {
  const bpmRef = useRef(bpm);
  const countRef = useRef(beatCount);
  const onBeatRef = useRef(onBeat);

  bpmRef.current = bpm;
  countRef.current = beatCount;
  onBeatRef.current = onBeat;

  useEffect(() => {
    if (!isRunning) return;

    let cancelled = false;
    let timer: number | undefined;
    let beat = 0;
    let nextAt = performance.now();

    const interval = () => 60000 / clamp(bpmRef.current, MIN_BPM, 200);

    const fire = (index: number) => {
      onBeatRef.current(index, index % 4 === 0);
    };

    const tick = () => {
      if (cancelled) return;

      const now = performance.now();
      const wait = interval();

      // Recover from long pauses (background tab, sleeping laptop) cleanly.
      if (now - nextAt > wait * 2) nextAt = now + wait;

      fire(beat);
      beat = (beat + 1) % countRef.current;
      nextAt += wait;

      timer = window.setTimeout(tick, Math.max(0, nextAt - performance.now()));
    };

    // Start on the downbeat immediately, then lock to the requested tempo.
    fire(0);
    beat = 1;
    nextAt = performance.now() + interval();
    timer = window.setTimeout(tick, interval());

    return () => {
      cancelled = true;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [isRunning]);
}
