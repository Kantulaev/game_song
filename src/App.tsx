import { useCallback, useEffect, useRef, useState } from 'react';
import { MousePointerClick } from 'lucide-react';
import { BeatCard } from './components/BeatCard';
import { ControlDeck } from './components/ControlDeck';
import { Header } from './components/Header';
import { Toast } from './components/Toast';
import {
  BEAT_COUNT,
  DEFAULT_SETTINGS,
  DEFAULT_WORDS,
  LYRICS_KEY,
  MAX_WORD_LENGTH,
  MUSIC_SRC,
  STORAGE_KEY,
  normalizeBpm,
  sanitizeLyrics,
  sanitizeSettings,
} from './constants';
import { useAudioEngine } from './hooks/useAudioEngine';
import { useBurstEffects } from './hooks/useBurstEffects';
import { useLocalStorageState } from './hooks/useLocalStorageState';
import { useMetronome } from './hooks/useMetronome';
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion';
import type { Ripple, Settings } from './types';

interface ToastMessage {
  id: number;
  message: string;
}

export default function App() {
  const [settings, setSettings] = useLocalStorageState<Settings>(
    STORAGE_KEY,
    DEFAULT_SETTINGS,
    sanitizeSettings,
  );
  const [lyrics, setLyrics] = useLocalStorageState<string[]>(
    LYRICS_KEY,
    [...DEFAULT_WORDS],
    sanitizeLyrics,
  );

  const [isRunning, setIsRunning] = useState(false);
  const [beatIndex, setBeatIndex] = useState(-1);
  const [previewIndex, setPreviewIndex] = useState(-1);
  const [ripple, setRipple] = useState<Ripple | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const reducedMotion = usePrefersReducedMotion();

  const cardRefs = useRef<Array<HTMLDivElement | null>>([]);
  const musicRef = useRef<HTMLAudioElement | null>(null);
  const rippleCounter = useRef(0);
  const previewTimer = useRef<number | undefined>(undefined);
  const tapTimes = useRef<number[]>([]);
  const toastCounter = useRef(0);

  const updateSettings = useCallback(
    (patch: Partial<Settings>) => {
      setSettings((previous) =>
        sanitizeSettings({ ...previous, ...patch }),
      );
    },
    [setSettings],
  );

  const showToast = useCallback((message: string) => {
    toastCounter.current += 1;
    setToast({ id: toastCounter.current, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast((current) =>
        current && current.id === toast.id ? null : current,
      );
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleMusicError = useCallback(() => {
    setSettings((previous) =>
      previous.source === 'music'
        ? sanitizeSettings({ ...previous, source: 'synth' })
        : previous,
    );
    showToast('Music could not load — switched to the synth kit.');
  }, [setSettings, showToast]);

  const { ensureContext, playBeat, playMusic, pauseMusic } = useAudioEngine({
    musicRef,
    volume: settings.volume,
    muted: settings.muted,
    source: settings.source,
    kit: settings.kit,
    onMusicError: handleMusicError,
  });

  const { canvasRef, burst } = useBurstEffects(
    settings.burst,
    reducedMotion,
  );

  const triggerBurst = useCallback(
    (index: number, intensity = 1) => {
      const element = cardRefs.current[index];
      if (!element) return;

      const rect = element.getBoundingClientRect();
      burst(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2,
        intensity,
      );

      if (!reducedMotion) {
        rippleCounter.current += 1;
        setRipple({ index, id: rippleCounter.current });
      }
    },
    [burst, reducedMotion],
  );

  const handleBeat = useCallback(
    (beat: number, accent: boolean) => {
      setBeatIndex(beat);
      setPreviewIndex(-1);
      playBeat(beat, accent);
      triggerBurst(beat, 0.45);
    },
    [playBeat, triggerBurst],
  );

  useMetronome({
    isRunning,
    bpm: settings.bpm,
    onBeat: handleBeat,
  });

  const handlePreview = useCallback(
    (index: number) => {
      setPreviewIndex(index);
      playBeat(index, index % 4 === 0);
      triggerBurst(index);

      if (previewTimer.current !== undefined) {
        window.clearTimeout(previewTimer.current);
      }
      previewTimer.current = window.setTimeout(() => {
        setPreviewIndex(-1);
      }, 480);
    },
    [playBeat, triggerBurst],
  );

  const handleTogglePlayback = useCallback(() => {
    if (isRunning) {
      setIsRunning(false);
      setBeatIndex(-1);
      return;
    }

    setPreviewIndex(-1);

    // Unlock audio inside the actual click/tap gesture.
    if (settings.source === 'music') {
      playMusic();
    } else {
      ensureContext();
    }

    setIsRunning(true);
  }, [isRunning, settings.source, playMusic, ensureContext]);

  useEffect(() => {
    if (isRunning && settings.source === 'music') {
      playMusic();
    } else {
      pauseMusic();
    }
  }, [isRunning, settings.source, playMusic, pauseMusic]);

  useEffect(() => {
    return () => {
      if (previewTimer.current !== undefined) {
        window.clearTimeout(previewTimer.current);
      }
    };
  }, []);

  const previousKit = useRef(settings.kit);
  useEffect(() => {
    if (previousKit.current === settings.kit) return;
    previousKit.current = settings.kit;
    if (settings.source === 'synth' && settings.kit !== 'mute') {
      playBeat(0, true);
    }
  }, [settings.kit, settings.source, playBeat]);

  const previousBurst = useRef(settings.burst);
  useEffect(() => {
    if (previousBurst.current === settings.burst) return;
    previousBurst.current = settings.burst;
    triggerBurst(0);
  }, [settings.burst, triggerBurst]);

  const handleBpmChange = useCallback(
    (value: number) => updateSettings({ bpm: normalizeBpm(value) }),
    [updateSettings],
  );

  const handleTapTempo = useCallback(() => {
    const now = performance.now();
    const taps = tapTimes.current;

    if (taps.length > 0 && now - taps[taps.length - 1] > 2000) {
      taps.length = 0;
    }
    taps.push(now);
    if (taps.length > 5) taps.shift();

    if (taps.length >= 2) {
      let total = 0;
      for (let i = 1; i < taps.length; i += 1) {
        total += taps[i] - taps[i - 1];
      }
      const average = total / (taps.length - 1);
      if (average > 0) {
        updateSettings({ bpm: normalizeBpm(60000 / average) });
      }
    }
  }, [updateSettings]);

  const handleWordChange = useCallback(
    (index: number, word: string) => {
      setLyrics((previous) =>
        previous.map((item, itemIndex) =>
          itemIndex === index ? word.slice(0, MAX_WORD_LENGTH) : item,
        ),
      );
    },
    [setLyrics],
  );

  const handleResetWords = useCallback(() => {
    setLyrics([...DEFAULT_WORDS]);
    showToast('Lyrics reset to the holiday classic.');
  }, [setLyrics, showToast]);

  const handleToggleMute = useCallback(() => {
    setSettings((previous) => ({ ...previous, muted: !previous.muted }));
  }, [setSettings]);

  const toggleRef = useRef(handleTogglePlayback);
  const tapRef = useRef(handleTapTempo);
  const muteRef = useRef(handleToggleMute);
  toggleRef.current = handleTogglePlayback;
  tapRef.current = handleTapTempo;
  muteRef.current = handleToggleMute;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target !== null &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (typing) return;

      if (event.code === 'Space' || event.key === ' ') {
        event.preventDefault();
        toggleRef.current();
        return;
      }

      const key = event.key.toLowerCase();
      if (key === 't') {
        event.preventDefault();
        tapRef.current();
      } else if (key === 'm') {
        event.preventDefault();
        muteRef.current();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const activeIndex = isRunning ? beatIndex : previewIndex;
  const beatMs = Math.round(60000 / settings.bpm);

  return (
    <main className="app">
      <Header
        isRunning={isRunning}
        beatIndex={beatIndex}
        previewIndex={previewIndex}
      />

      <ControlDeck
        settings={settings}
        isRunning={isRunning}
        reducedMotion={reducedMotion}
        onSettingsChange={updateSettings}
        onBpmChange={handleBpmChange}
        onTapTempo={handleTapTempo}
        onToggleMute={handleToggleMute}
        onTogglePlayback={handleTogglePlayback}
        onResetWords={handleResetWords}
      />

      <section className="board" aria-label="Eight beat karaoke board">
        <div className="board-head">
          <span className="board-title">The beat board</span>
          <span className="board-tip">
            <MousePointerClick size={13} aria-hidden="true" />
            Click a card to preview · click a word to write lyrics
          </span>
        </div>

        <div className={`beat-grid${isRunning ? ' is-running' : ''}`}>
          {lyrics.map((word, index) => (
            <BeatCard
              key={index}
              index={index}
              word={word}
              isActive={activeIndex === index}
              beatMs={beatMs}
              rippleId={
                ripple && ripple.index === index ? ripple.id : 0
              }
              onWordChange={handleWordChange}
              onPreview={handlePreview}
              innerRef={(node) => {
                cardRefs.current[index] = node;
              }}
            />
          ))}
        </div>

        <div className="board-foot">
          <div className="rail" role="group" aria-label="Beat cycle">
            <span className="rail-label">Cycle</span>
            <div className="rail-dots">
              {Array.from({ length: BEAT_COUNT }, (_, index) => (
                <button
                  key={index}
                  type="button"
                  className={`rail-dot${
                    activeIndex === index ? ' is-active' : ''
                  }`}
                  aria-label={`Preview beat ${index + 1}`}
                  aria-current={activeIndex === index ? 'true' : undefined}
                  onClick={() => handlePreview(index)}
                />
              ))}
            </div>
            <span className="rail-count" aria-hidden="true">
              {activeIndex >= 0
                ? String(activeIndex + 1).padStart(2, '0')
                : '--'}
              <span> / 08</span>
            </span>
          </div>

          <p className="board-save">
            Your lyrics and settings are saved on this device.
          </p>
        </div>
      </section>

      <footer className="page-foot">
        <p>Made for festive jam sessions · 8-beat loop</p>
        <p className="keys">
          <span>
            <kbd>Space</kbd> play / stop
          </span>
          <span>
            <kbd>T</kbd> tap tempo
          </span>
          <span>
            <kbd>M</kbd> mute
          </span>
        </p>
      </footer>

      <canvas ref={canvasRef} id="fx-canvas" aria-hidden="true" />

      <audio
        ref={musicRef}
        src={MUSIC_SRC}
        loop
        preload="auto"
        className="sr-only"
        aria-hidden="true"
      />

      {toast ? <Toast key={toast.id} message={toast.message} /> : null}

      <span className="sr-only" aria-live="polite">
        {isRunning ? 'Playback started' : 'Playback stopped'}
      </span>
    </main>
  );
}
