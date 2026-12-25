import { useEffect, useRef, useState } from 'react';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

/** Animates a number from its previous value to `value` (e.g. 0 -> 156.0). Plain text, so it also works inside SVG. */
export function CountUp({ value, duration = 900 }) {
  const target = Number(value);
  const decimals = typeof value === 'string' && value.includes('.') ? value.split('.')[1].length : 0;
  const [shown, setShown] = useState(() => (prefersReducedMotion() || !Number.isFinite(target) ? target : 0));
  const from = useRef(0);

  useEffect(() => {
    if (!Number.isFinite(target) || prefersReducedMotion()) {
      setShown(target);
      return undefined;
    }
    const start = performance.now();
    const begin = from.current;
    let frame;
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - (1 - progress) ** 3;
      setShown(begin + (target - begin) * eased);
      if (progress < 1) frame = requestAnimationFrame(tick);
      else from.current = target;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  if (!Number.isFinite(target)) return <>{value}</>;
  return <>{shown.toFixed(decimals)}</>;
}
