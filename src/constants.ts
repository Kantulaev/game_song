import type {
  AudioSource,
  BurstStyle,
  Settings,
  SoundKit,
} from './types';

export const BEAT_COUNT = 8;
export const MIN_BPM = 40;
export const MAX_BPM = 200;
export const DEFAULT_BPM = 186;
export const MAX_WORD_LENGTH = 26;
export const STORAGE_KEY = 'holiday-beat:settings';
export const LYRICS_KEY = 'holiday-beat:lyrics';
export const MUSIC_SRC = `${import.meta.env.BASE_URL}Music.mp3`;

export const DEFAULT_WORDS: readonly string[] = [
  'JINGLE',
  'JINGLE',
  'BELL',
  'BELL',
  'SANTA',
  'SANTA',
  'ELF',
  'ELF',
];

export const DEFAULT_SETTINGS: Settings = {
  bpm: DEFAULT_BPM,
  source: 'music',
  kit: 'bells',
  burst: 'confetti',
  volume: 80,
  muted: false,
};

export const SOURCE_OPTIONS: ReadonlyArray<{
  value: AudioSource;
  label: string;
  hint: string;
}> = [
  {
    value: 'music',
    label: 'Music track',
    hint: 'Plays the holiday track at its original speed.',
  },
  {
    value: 'synth',
    label: 'Synth kit',
    hint: 'Generates a metronome click with the selected kit.',
  },
];

export const KIT_OPTIONS: ReadonlyArray<{
  value: SoundKit;
  label: string;
  hint: string;
}> = [
  {
    value: 'bells',
    label: 'Holiday bells',
    hint: 'Sparkling bell harmonics.',
  },
  {
    value: 'cartoon',
    label: 'Toy pop',
    hint: 'Bouncy cartoon blips.',
  },
  {
    value: 'arcade',
    label: '8-bit arcade',
    hint: 'Chiptune square waves.',
  },
  {
    value: 'drumkit',
    label: '808 drum kit',
    hint: 'Deep kick and crisp snare.',
  },
  {
    value: 'woodblock',
    label: 'Woodblock',
    hint: 'A dry, woody click.',
  },
  {
    value: 'mute',
    label: 'Silent',
    hint: 'Visual beats only.',
  },
];

export const BURST_OPTIONS: ReadonlyArray<{
  value: BurstStyle;
  label: string;
  hint: string;
}> = [
  {
    value: 'confetti',
    label: 'Party confetti',
    hint: 'A classic shower of colour.',
  },
  {
    value: 'stars',
    label: 'Stars & snow',
    hint: 'Golden stars in a frosty flurry.',
  },
  {
    value: 'bubble',
    label: 'Bubble pop',
    hint: 'Floaty cartoon bubbles.',
  },
  {
    value: 'candy',
    label: 'Candy sparks',
    hint: 'Sweet little swirls.',
  },
  {
    value: 'firework',
    label: 'Firework',
    hint: 'A bright, fast explosion.',
  },
  {
    value: 'subtle',
    label: 'Subtle glow',
    hint: 'Just a soft ring of light.',
  },
];

const AUDIO_SOURCES: readonly AudioSource[] = ['music', 'synth'];
const SOUND_KITS: readonly SoundKit[] = [
  'bells',
  'cartoon',
  'arcade',
  'drumkit',
  'woodblock',
  'mute',
];
const BURST_STYLES: readonly BurstStyle[] = [
  'confetti',
  'stars',
  'bubble',
  'candy',
  'firework',
  'subtle',
];

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function normalizeBpm(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_BPM;
  return clamp(Math.round(value), MIN_BPM, MAX_BPM);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function sanitizeSettings(raw: unknown): Settings {
  if (!isRecord(raw)) return { ...DEFAULT_SETTINGS };

  const bpm =
    typeof raw.bpm === 'number' ? normalizeBpm(raw.bpm) : DEFAULT_BPM;
  const source =
    typeof raw.source === 'string' &&
    AUDIO_SOURCES.includes(raw.source as AudioSource)
      ? (raw.source as AudioSource)
      : DEFAULT_SETTINGS.source;
  const kit =
    typeof raw.kit === 'string' && SOUND_KITS.includes(raw.kit as SoundKit)
      ? (raw.kit as SoundKit)
      : DEFAULT_SETTINGS.kit;
  const burst =
    typeof raw.burst === 'string' &&
    BURST_STYLES.includes(raw.burst as BurstStyle)
      ? (raw.burst as BurstStyle)
      : DEFAULT_SETTINGS.burst;
  const volume =
    typeof raw.volume === 'number'
      ? clamp(Math.round(raw.volume), 0, 100)
      : DEFAULT_SETTINGS.volume;
  const muted =
    typeof raw.muted === 'boolean' ? raw.muted : DEFAULT_SETTINGS.muted;

  return { bpm, source, kit, burst, volume, muted };
}

export function sanitizeLyrics(raw: unknown): string[] {
  if (!Array.isArray(raw) || raw.length !== BEAT_COUNT) {
    return [...DEFAULT_WORDS];
  }
  return raw.map((word) =>
    typeof word === 'string'
      ? word.replace(/\s+/g, ' ').slice(0, MAX_WORD_LENGTH)
      : '',
  );
}
