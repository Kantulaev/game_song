export type AudioSource = 'music' | 'synth';

export type SoundKit =
  | 'bells'
  | 'cartoon'
  | 'arcade'
  | 'drumkit'
  | 'woodblock'
  | 'mute';

export type BurstStyle =
  | 'confetti'
  | 'stars'
  | 'bubble'
  | 'candy'
  | 'firework'
  | 'subtle';

export interface Settings {
  bpm: number;
  source: AudioSource;
  kit: SoundKit;
  burst: BurstStyle;
  volume: number;
  muted: boolean;
}

export interface Ripple {
  index: number;
  id: number;
}
