import { useCallback, useEffect, useRef, type RefObject } from 'react';
import type { AudioSource, SoundKit } from '../types';

interface AudioEngineOptions {
  musicRef: RefObject<HTMLAudioElement | null>;
  volume: number;
  muted: boolean;
  source: AudioSource;
  kit: SoundKit;
  onMusicError: () => void;
}

/**
 * Owns the Web Audio graph (synth kits) and the looping music element.
 * Settings are mirrored into a ref so event callbacks always read the latest
 * values without being re-created on every render.
 */
export function useAudioEngine({
  musicRef,
  volume,
  muted,
  source,
  kit,
  onMusicError,
}: AudioEngineOptions) {
  const contextRef = useRef<AudioContext | null>(null);
  const synthGainRef = useRef<GainNode | null>(null);
  const musicFailedRef = useRef(false);
  const settingsRef = useRef({ volume, muted, source, kit });
  const onMusicErrorRef = useRef(onMusicError);

  settingsRef.current = { volume, muted, source, kit };
  onMusicErrorRef.current = onMusicError;

  const ensureContext = useCallback((): AudioContext | null => {
    const AudioContextClass =
      window.AudioContext ??
      (
        window as unknown as {
          webkitAudioContext?: typeof AudioContext;
        }
      ).webkitAudioContext;

    if (!AudioContextClass) return null;

    if (!contextRef.current) {
      const context = new AudioContextClass();
      const gain = context.createGain();
      const level = settingsRef.current.muted
        ? 0
        : settingsRef.current.volume / 100;
      gain.gain.value = level;
      gain.connect(context.destination);
      contextRef.current = context;
      synthGainRef.current = gain;
    }

    if (contextRef.current.state === 'suspended') {
      void contextRef.current.resume();
    }

    return contextRef.current;
  }, []);

  useEffect(() => {
    const audio = musicRef.current;
    if (!audio) return;

    const handleError = () => {
      if (musicFailedRef.current) return;
      musicFailedRef.current = true;
      onMusicErrorRef.current();
    };

    audio.addEventListener('error', handleError);
    audio.volume = settingsRef.current.muted
      ? 0
      : settingsRef.current.volume / 100;

    return () => audio.removeEventListener('error', handleError);
  }, [musicRef]);

  useEffect(() => {
    const level = muted ? 0 : volume / 100;
    const context = contextRef.current;
    const gain = synthGainRef.current;

    if (context && gain) {
      gain.gain.cancelScheduledValues(context.currentTime);
      gain.gain.setTargetAtTime(level, context.currentTime, 0.02);
    }

    if (musicRef.current) {
      musicRef.current.volume = level;
    }
  }, [volume, muted, musicRef]);

  const playMusic = useCallback(() => {
    const audio = musicRef.current;
    if (!audio) return;

    if (musicFailedRef.current) {
      musicFailedRef.current = false;
      audio.load();
    }

    audio.volume = settingsRef.current.muted
      ? 0
      : settingsRef.current.volume / 100;

    const promise = audio.play();
    if (promise) {
      promise.catch(() => {
        // The `error` event covers missing/undecodable files. A rejected
        // `play()` is usually an autoplay policy issue, which the next click
        // resolves, so do not force a source switch here.
      });
    }
  }, [musicRef]);

  const pauseMusic = useCallback(() => {
    musicRef.current?.pause();
  }, [musicRef]);

  const playBeat = useCallback(
    (beatIndex: number, accent: boolean) => {
      const current = settingsRef.current;
      if (current.source !== 'synth' || current.kit === 'mute') return;

      const context = ensureContext();
      const out = synthGainRef.current;
      if (!context || !out) return;

      const now = context.currentTime;
      const isDownbeat = beatIndex % 4 === 0 || accent;
      const kit = current.kit;

      const tone = (
        type: OscillatorType,
        frequency: number,
        duration: number,
        peak: number,
        glideTo?: number,
      ) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(frequency, now);
        if (glideTo !== undefined) {
          oscillator.frequency.exponentialRampToValueAtTime(
            glideTo,
            now + duration,
          );
        }
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(peak, now + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        oscillator.connect(gain).connect(out);
        oscillator.start(now);
        oscillator.stop(now + duration + 0.03);
      };

      const noise = (duration: number, peak: number, highpass: number) => {
        const length = Math.max(1, Math.floor(context.sampleRate * duration));
        const buffer = context.createBuffer(1, length, context.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i += 1) {
          data[i] = Math.random() * 2 - 1;
        }

        const sourceNode = context.createBufferSource();
        sourceNode.buffer = buffer;
        const filter = context.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = highpass;
        const gain = context.createGain();
        gain.gain.setValueAtTime(peak, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        sourceNode.connect(filter).connect(gain).connect(out);
        sourceNode.start(now);
        sourceNode.stop(now + duration + 0.02);
      };

      switch (kit) {
        case 'bells': {
          const base = isDownbeat
            ? 880
            : beatIndex % 2 === 0
              ? 659.25
              : 523.25;
          const harmonics: Array<[number, OscillatorType]> = [
            [1, 'sine'],
            [2.76, 'sine'],
            [5.4, 'triangle'],
          ];
          harmonics.forEach(([multiplier, type], index) => {
            tone(
              type,
              base * multiplier,
              isDownbeat ? 0.3 : 0.18,
              (isDownbeat ? 0.23 : 0.15) / (index + 1),
            );
          });
          break;
        }

        case 'cartoon': {
          if (isDownbeat) {
            const oscillator = context.createOscillator();
            const gain = context.createGain();
            oscillator.type = 'sine';
            oscillator.frequency.setValueAtTime(220, now);
            oscillator.frequency.exponentialRampToValueAtTime(780, now + 0.1);
            oscillator.frequency.exponentialRampToValueAtTime(420, now + 0.2);
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.exponentialRampToValueAtTime(0.3, now + 0.008);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
            oscillator.connect(gain).connect(out);
            oscillator.start(now);
            oscillator.stop(now + 0.25);
          } else {
            tone(
              'sine',
              400 + beatIndex * 60,
              0.1,
              0.22,
              950 + beatIndex * 60,
            );
          }
          break;
        }

        case 'arcade': {
          const scale = [
            261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25,
          ];
          const note = scale[beatIndex % scale.length];
          tone(
            'square',
            isDownbeat ? note * 2 : note,
            isDownbeat ? 0.14 : 0.1,
            0.1,
          );
          break;
        }

        case 'drumkit': {
          if (isDownbeat) {
            tone('sine', 150, 0.24, 0.38, 48);
          } else {
            noise(0.11, 0.18, 1100);
          }
          break;
        }

        case 'woodblock':
        default: {
          tone('sine', isDownbeat ? 1200 : 800, 0.05, 0.26);
          break;
        }
      }
    },
    [ensureContext],
  );

  useEffect(() => {
    return () => {
      musicRef.current?.pause();
      if (contextRef.current && contextRef.current.state !== 'closed') {
        void contextRef.current.close();
      }
      contextRef.current = null;
      synthGainRef.current = null;
    };
  }, [musicRef]);

  return {
    ensureContext,
    playBeat,
    playMusic,
    pauseMusic,
  };
}
