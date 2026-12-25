import { STATUS } from '../lib/glucose.js';

export function StatusBadge({ status }) {
  const { label, icon } = STATUS[status];
  return (
    <span className={`badge badge--${status}`}>
      <span aria-hidden="true">{icon}</span> {label}
    </span>
  );
}
