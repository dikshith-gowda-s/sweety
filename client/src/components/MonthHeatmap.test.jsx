import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MonthHeatmap } from './MonthHeatmap.jsx';

const month = {
  from: '2026-10-01',
  to: '2026-10-31',
  days: Array.from({ length: 31 }, (_, i) => {
    const date = `2026-10-${String(i + 1).padStart(2, '0')}`;
    if (date === '2026-10-14') return { date, count: 3, average: 124.3, status: 'ok', future: false };
    return { date, count: 0, average: null, status: null, future: i >= 20 };
  }),
};

describe('MonthHeatmap', () => {
  it('describes every day in words for screen readers', () => {
    render(<MonthHeatmap month={month} selected="2026-10-14" onSelect={() => {}} />);
    const day = screen.getByRole('button', { name: '14 October: average 124.3 mg/dl, in range, 3 readings' });
    expect(day).toHaveAttribute('aria-current', 'date');
    expect(screen.getByRole('button', { name: '21 October: future' })).toBeDisabled();
    expect(screen.getByRole('heading', { name: 'October 2026' })).toBeInTheDocument();
  });

  it('opens a day when it is clicked', async () => {
    const onSelect = vi.fn();
    render(<MonthHeatmap month={month} selected="2026-10-14" onSelect={onSelect} />);
    await userEvent.setup().click(screen.getByRole('button', { name: '2 October: no readings' }));
    expect(onSelect).toHaveBeenCalledWith('2026-10-02');
  });
});
