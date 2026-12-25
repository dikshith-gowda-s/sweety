import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { GlucoseGauge } from './GlucoseGauge.jsx';

describe('GlucoseGauge', () => {
  it('describes the latest reading in words', () => {
    render(<GlucoseGauge isToday reading={{ slot: 'after_breakfast', slotLabel: 'After breakfast', value: 192 }} />);
    expect(screen.getByRole('img', {
      name: 'Latest reading today: 192 mg/dl, After breakfast, High. Target 70 to 180 mg/dl.',
    })).toBeInTheDocument();
  });

  it('uses the fasting target for a fasting reading', () => {
    render(<GlucoseGauge isToday reading={{ slot: 'morning_fasting', slotLabel: 'Morning (fasting)', value: 120 }} />);
    expect(screen.getByRole('img', { name: /In range\. Target 70 to 130 mg\/dl/ })).toBeInTheDocument();
  });

  it('has a friendly empty state', () => {
    render(<GlucoseGauge isToday reading={null} />);
    expect(screen.getByRole('img', { name: 'No readings today yet.' })).toBeInTheDocument();
  });
});
