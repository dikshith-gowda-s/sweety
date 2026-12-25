import { useState } from 'react';
import { statusFor } from '../lib/glucose.js';
import { StatusBadge } from './StatusBadge.jsx';
import { CountUp } from './CountUp.jsx';

export function SlotCard({ slot, reading, onAdd, onEdit, onDelete }) {
  const [confirming, setConfirming] = useState(false);
  const headingId = `slot-${slot.key}`;

  return (
    <article className={`slot-card${reading ? ' slot-card--filled' : ''}`} aria-labelledby={headingId}>
      <header className="slot-card__head">
        <span className="slot-card__icon" aria-hidden="true">{slot.icon}</span>
        <div>
          <h3 id={headingId}>{slot.label}</h3>
          <p className="slot-card__target">Target {slot.target.min}–{slot.target.max} mg/dl</p>
        </div>
      </header>

      {reading ? (
        <>
          <p className="slot-card__value"><span><CountUp value={reading.value} /></span>mg/dl</p>
          <div><StatusBadge status={statusFor(slot.key, reading.value)} /></div>
          {confirming ? (
            <div className="slot-card__confirm" role="group" aria-label={`Confirm deleting the ${slot.label} reading`}>
              <p>Delete this reading?</p>
              <div className="row">
                <button type="button" className="btn btn--danger btn--sm" onClick={onDelete}>Yes, delete</button>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setConfirming(false)}>Cancel</button>
              </div>
            </div>
          ) : (
            <div className="row slot-card__actions">
              <button type="button" className="btn btn--ghost btn--sm" onClick={onEdit} aria-label={`Edit ${slot.label} reading`}>Edit</button>
              <button type="button" className="btn btn--ghost btn--sm" onClick={() => setConfirming(true)} aria-label={`Delete ${slot.label} reading`}>Delete</button>
            </div>
          )}
        </>
      ) : (
        <>
          <p className="slot-card__empty">Not logged yet</p>
          <button type="button" className="btn btn--soft btn--sm" onClick={onAdd} aria-label={`Add ${slot.label} reading`}>+ Add reading</button>
        </>
      )}
    </article>
  );
}
