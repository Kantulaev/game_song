import { useEffect, useState, type CSSProperties } from 'react';
import {
  Minus,
  Music2,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BURST_OPTIONS,
  KIT_OPTIONS,
  MAX_BPM,
  MIN_BPM,
  SOURCE_OPTIONS,
  normalizeBpm,
} from '../constants';
import type { AudioSource, BurstStyle, Settings, SoundKit } from '../types';

interface ControlDeckProps {
  settings: Settings;
  isRunning: boolean;
  reducedMotion: boolean;
  onSettingsChange: (patch: Partial<Settings>) => void;
  onBpmChange: (bpm: number) => void;
  onTapTempo: () => void;
  onToggleMute: () => void;
  onTogglePlayback: () => void;
  onResetWords: () => void;
}

function rangeFill(value: number, min: number, max: number): CSSProperties {
  const percent = ((value - min) / (max - min)) * 100;
  return { '--fill': `${percent}%` } as CSSProperties;
}

function TempoField({
  bpm,
  onBpmChange,
  onTapTempo,
}: {
  bpm: number;
  onBpmChange: (bpm: number) => void;
  onTapTempo: () => void;
}) {
  const [draft, setDraft] = useState(String(bpm));

  useEffect(() => {
    setDraft(String(bpm));
  }, [bpm]);

  const commit = (raw: string) => {
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed)) {
      setDraft(String(bpm));
      return;
    }
    const next = normalizeBpm(parsed);
    onBpmChange(next);
    setDraft(String(next));
  };

  return (
    <div className="deck-col deck-tempo">
      <div className="deck-head">
        <span className="deck-title">Tempo</span>
        <span className="deck-note">
          {MIN_BPM}–{MAX_BPM} BPM
        </span>
      </div>

      <div className="tempo-row">
        <button
          type="button"
          className="step-btn"
          aria-label="Decrease tempo"
          onClick={() => onBpmChange(bpm - 1)}
        >
          <Minus size={16} />
        </button>

        <div className="bpm-display">
          <input
            className="bpm-input"
            type="text"
            inputMode="numeric"
            value={draft}
            aria-label="Tempo in beats per minute"
            onChange={(event) => {
              const raw = event.target.value.replace(/[^\d]/g, '').slice(0, 3);
              setDraft(raw);
              const parsed = Number.parseInt(raw, 10);
              if (
                Number.isFinite(parsed) &&
                parsed >= MIN_BPM &&
                parsed <= MAX_BPM
              ) {
                onBpmChange(parsed);
              }
            }}
            onBlur={(event) => commit(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                commit(event.currentTarget.value);
                event.currentTarget.blur();
              }
            }}
          />
          <span className="bpm-unit">BPM</span>
        </div>

        <button
          type="button"
          className="step-btn"
          aria-label="Increase tempo"
          onClick={() => onBpmChange(bpm + 1)}
        >
          <Plus size={16} />
        </button>

        <button
          type="button"
          className="tap-btn"
          onClick={onTapTempo}
          title="Tap the tempo, or press T"
        >
          Tap
        </button>
      </div>

      <input
        className="range"
        type="range"
        min={MIN_BPM}
        max={MAX_BPM}
        step={1}
        value={bpm}
        aria-label={`Tempo: ${bpm} beats per minute`}
        style={rangeFill(bpm, MIN_BPM, MAX_BPM)}
        onChange={(event) => onBpmChange(Number(event.target.value))}
      />

      <p className="deck-help">
        Drag the slider, tap the beat, or type a number.
      </p>
    </div>
  );
}

export function ControlDeck({
  settings,
  isRunning,
  reducedMotion,
  onSettingsChange,
  onBpmChange,
  onTapTempo,
  onToggleMute,
  onTogglePlayback,
  onResetWords,
}: ControlDeckProps) {
  const sourceHint =
    SOURCE_OPTIONS.find((option) => option.value === settings.source)?.hint ??
    '';
  const kitHint =
    KIT_OPTIONS.find((option) => option.value === settings.kit)?.hint ?? '';
  const burstHint =
    BURST_OPTIONS.find((option) => option.value === settings.burst)?.hint ??
    '';

  return (
    <section className="deck" aria-label="Playback and sound controls">
      <TempoField
        bpm={settings.bpm}
        onBpmChange={onBpmChange}
        onTapTempo={onTapTempo}
      />

      <div className="deck-col deck-sound">
        <div className="deck-head">
          <span className="deck-title">Sound</span>
          <span className="deck-note">
            {settings.source === 'music' ? (
              <>
                <Music2 size={12} /> Track · 1×
              </>
            ) : (
              'Synth'
            )}
          </span>
        </div>

        <div className="field-row">
          <label className="field">
            <span className="field-label">Source</span>
            <select
              id="source-select"
              className="select"
              value={settings.source}
              onChange={(event) =>
                onSettingsChange({
                  source: event.target.value as AudioSource,
                })
              }
            >
              {SOURCE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className="field">
            <span className="field-label">Kit</span>
            <select
              id="kit-select"
              className="select"
              value={settings.kit}
              disabled={settings.source === 'music'}
              title={
                settings.source === 'music'
                  ? 'Sound kits apply to the synth source'
                  : kitHint
              }
              onChange={(event) =>
                onSettingsChange({
                  kit: event.target.value as SoundKit,
                })
              }
            >
              {KIT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="volume-row">
          <button
            type="button"
            className="icon-btn"
            onClick={onToggleMute}
            aria-label={settings.muted ? 'Unmute audio' : 'Mute audio'}
            aria-pressed={settings.muted}
            title={settings.muted ? 'Unmute (M)' : 'Mute (M)'}
          >
            {settings.muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          <input
            className="range"
            type="range"
            min={0}
            max={100}
            step={1}
            value={settings.volume}
            aria-label={`Volume: ${settings.volume}%`}
            style={rangeFill(settings.volume, 0, 100)}
            onChange={(event) =>
              onSettingsChange({ volume: Number(event.target.value) })
            }
          />
          <span className="volume-value">{settings.volume}%</span>
        </div>

        <p className="deck-help">
          {settings.source === 'music'
            ? 'The track keeps its original speed. Kits apply to the synth source.'
            : kitHint || sourceHint}
        </p>
      </div>

      <div className="deck-col deck-fx">
        <div className="deck-head">
          <span className="deck-title">Celebration</span>
          <Sparkles size={13} className="deck-head-icon" aria-hidden="true" />
        </div>

        <label className="field">
          <span className="field-label">Burst effect</span>
          <select
            id="burst-select"
            className="select"
            value={settings.burst}
            onChange={(event) =>
              onSettingsChange({
                burst: event.target.value as BurstStyle,
              })
            }
          >
            {BURST_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <p className="deck-help">
          {reducedMotion
            ? 'Reduced motion is on — particle bursts are off.'
            : burstHint}
        </p>
      </div>

      <div className="deck-actions">
        <button
          type="button"
          className={`play-btn${isRunning ? ' is-running' : ''}`}
          onClick={onTogglePlayback}
          aria-pressed={isRunning}
          aria-label={isRunning ? 'Stop playback' : 'Start playback'}
        >
          {isRunning ? (
            <Square size={16} fill="currentColor" />
          ) : (
            <Play size={18} fill="currentColor" />
          )}
          <span>{isRunning ? 'Stop' : 'Start'}</span>
        </button>

        <button
          type="button"
          className="ghost-btn"
          onClick={onResetWords}
          title="Reset all eight words"
        >
          <RotateCcw size={14} />
          Reset words
        </button>
      </div>
    </section>
  );
}
