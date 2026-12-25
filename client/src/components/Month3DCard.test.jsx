import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Month3DCard } from './Month3DCard.jsx';

// jsdom has no WebGL, so the 3D scene itself is replaced by a stand-in.
vi.mock('./Month3D.jsx', () => ({ default: () => <div data-testid="scene" /> }));

const month = { from: '2026-10-01', to: '2026-10-31', days: [] };

describe('Month3DCard', () => {
  it('lazy-loads the 3D scene and explains it in words', async () => {
    render(<Month3DCard month={month} selected="2026-10-15" onSelect={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Your month in 3D' })).toBeInTheDocument();
    expect(screen.getByText(/same data as the month calendar/)).toBeInTheDocument();
    expect(await screen.findByTestId('scene')).toBeInTheDocument();
  });
});
