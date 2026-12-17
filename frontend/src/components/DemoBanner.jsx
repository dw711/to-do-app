import { useState } from 'react';

// Portfolio site linked from the banner.
const PORTFOLIO_URL = 'https://duowang.dev';

// Slim bar pinned to the top of the board while in demo mode.
export default function DemoBanner({ onReset }) {
  const [resetting, setResetting] = useState(false);

  async function reset() {
    setResetting(true);
    try {
      await onReset();
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="demo-banner" role="region" aria-label="Demo mode">
      <p className="demo-banner-text">
        <strong>Demo mode</strong> — changes stay in your browser.{' '}
        <span className="demo-banner-credit">
          Built by Jack Wang · <a href={PORTFOLIO_URL}>duowang.dev</a>
        </span>
      </p>
      <button type="button" className="demo-reset-btn" onClick={reset} disabled={resetting}>
        Reset demo
      </button>
    </div>
  );
}
