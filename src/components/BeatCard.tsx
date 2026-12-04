import type { CSSProperties } from 'react';
import { Play, Star } from 'lucide-react';
import { MAX_WORD_LENGTH } from '../constants';

interface BeatCardProps {
  index: number;
  word: string;
  isActive: boolean;
  beatMs: number;
  rippleId: number;
  onWordChange: (index: number, word: string) => void;
  onPreview: (index: number) => void;
  innerRef: (node: HTMLDivElement | null) => void;
}

export function BeatCard({
  index,
  word,
  isActive,
  beatMs,
  rippleId,
  onWordChange,
  onPreview,
  innerRef,
}: BeatCardProps) {
  const isAccent = index % 4 === 0;
  const style = { '--beat-ms': `${beatMs}ms` } as CSSProperties;

  const preview = () => onPreview(index);

  return (
    <article
      ref={innerRef}
      className={`beat-card${isActive ? ' is-active' : ''}`}
      style={style}
      onClick={(event) => {
        const target = event.target as HTMLElement;
        if (target.closest('.card-word, .card-preview-btn')) return;
        preview();
      }}
    >
      <div className="card-top">
        <span className="card-index">
          Beat {String(index + 1).padStart(2, '0')}
        </span>
        <div className="card-top-right">
          <span className={`card-badge${isAccent ? ' is-accent' : ''}`}>
            {isAccent ? <Star size={10} fill="currentColor" /> : null}
            <span className="badge-label">
              {isAccent ? 'Accent' : 'Beat'}
            </span>
          </span>
          <button
            type="button"
            className="card-preview-btn"
            onClick={(event) => {
              event.stopPropagation();
              preview();
            }}
            aria-label={`Preview beat ${index + 1}`}
            title={`Preview beat ${index + 1}`}
          >
            <Play size={11} fill="currentColor" />
          </button>
        </div>
      </div>

      <div className="card-word-wrap">
        <input
          className={`card-word${word.length > 11 ? ' is-long' : ''}`}
          value={word}
          maxLength={MAX_WORD_LENGTH}
          placeholder="Type…"
          aria-label={`Lyrics for beat ${index + 1}`}
          spellCheck={false}
          autoComplete="off"
          onClick={(event) => event.stopPropagation()}
          onChange={(event) => onWordChange(index, event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === 'Escape') {
              event.currentTarget.blur();
            }
          }}
        />
      </div>

      <div className="card-bar" aria-hidden="true">
        <span />
      </div>

      {rippleId > 0 ? (
        <span key={rippleId} className="card-ripple" aria-hidden="true" />
      ) : null}
    </article>
  );
}
