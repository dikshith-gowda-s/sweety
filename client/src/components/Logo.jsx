export function Logo({ light = false }) {
  return (
    <span className={`logo${light ? ' logo--light' : ''}`}>
      <span className="logo__mark" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="22" height="22">
          <path d="M12 2.5c3.5 4.6 7 8.6 7 12.2a7 7 0 0 1-14 0C5 11.1 8.5 7.1 12 2.5z" fill="currentColor" />
        </svg>
      </span>
      <span className="logo__text">Sweety</span>
    </span>
  );
}
