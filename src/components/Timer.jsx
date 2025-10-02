import React, { useEffect, useRef, useState } from 'react';
import { fmtTime } from '../utils/format';

/**
 * A persistent countdown timer that can be paused.
 * - When paused, it displays the static total duration (or frozen remaining if provided).
 * - When active, it counts down from the absolute `deadline`.
 */
export default function Timer({ deadline, onExpire, runningKey, isPaused, duration, pausedRemaining }) {
  // Initialize state; when paused we'll replace with frozen remaining if present.
  const [remaining, setRemaining] = useState(duration);

  const firedForKeyRef = useRef(null);
  const rafRef = useRef(0);

  useEffect(() => {
    // Always reset the expiry guard when the question (runningKey) changes.
    firedForKeyRef.current = null;

    // If the interview is paused, show frozen remaining if given; else show full duration.
    if (isPaused) {
      setRemaining(
        Number.isFinite(pausedRemaining) ? Math.max(0, Math.floor(pausedRemaining)) : duration
      );
      return () => cancelAnimationFrame(rafRef.current);
    }

    // If not paused, and there's no deadline, show 0.
    if (!deadline) {
      setRemaining(0);
      return;
    }

    // If not paused, begin the countdown loop.
    const tick = () => {
      const now = Date.now();
      const leftMs = Math.max(0, deadline - now);
      const leftSec = Math.ceil(leftMs / 1000);
      setRemaining(leftSec);

      if (leftMs <= 0) {
        if (firedForKeyRef.current !== runningKey) {
          firedForKeyRef.current = runningKey;
          onExpire?.();
        }
        return; // Stop ticking after expiry.
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    
    return () => cancelAnimationFrame(rafRef.current);

  }, [deadline, onExpire, runningKey, isPaused, duration, pausedRemaining]);

  return <span className="badge text-bg-dark">{fmtTime(remaining)}</span>;
}
