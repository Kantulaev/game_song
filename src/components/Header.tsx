import { Bell } from 'lucide-react';

interface HeaderProps {
  isRunning: boolean;
  beatIndex: number;
  previewIndex: number;
}

export function Header({ isRunning, beatIndex, previewIndex }: HeaderProps) {
  const activeBeat = isRunning ? beatIndex : previewIndex;
  const label = isRunning ? 'Live' : previewIndex >= 0 ? 'Preview' : 'Ready';
  const count = activeBeat < 0 ? null : `${activeBeat + 1}/8`;

  return (
    <header className="masthead">
      <div className="brand">
        <span className="brand-mark" aria-hidden="true">
          <Bell size={27} strokeWidth={2.2} />
        </span>
        <div className="brand-copy">
          <p className="eyebrow">Holiday loop studio</p>
          <h1>
            Holiday <em>Beat &amp; Karaoke</em>
          </h1>
          <p className="tagline">
            Eight words. One groove. Write your own lyrics and let it glow.
          </p>
        </div>
      </div>

      <div
        className={`status-pill${isRunning ? ' is-live' : ''}${
          previewIndex >= 0 && !isRunning ? ' is-preview' : ''
        }`}
        aria-hidden="true"
      >
        <span className="status-dot" />
        <span className="status-label">{label}</span>
        {count ? <span className="status-count">{count}</span> : null}
        {isRunning ? (
          <span className="eq">
            <i />
            <i />
            <i />
            <i />
          </span>
        ) : null}
      </div>
    </header>
  );
}
