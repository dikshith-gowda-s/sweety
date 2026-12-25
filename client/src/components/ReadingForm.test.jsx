import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReadingForm } from './ReadingForm.jsx';
import { ApiError } from '../api.js';

const TODAY = '2026-10-15';

function setup(props = {}) {
  const onSubmit = props.onSubmit ?? vi.fn().mockResolvedValue(undefined);
  const user = userEvent.setup();
  render(<ReadingForm today={TODAY} {...props} onSubmit={onSubmit} />);
  return {
    user,
    onSubmit,
    date: screen.getByLabelText(/^date$/i),
    slot: screen.getByLabelText(/time of day/i),
    value: screen.getByLabelText(/glucose value/i),
    save: () => user.click(screen.getByRole('button', { name: /save/i })),
  };
}

describe('ReadingForm', () => {
  it('asks for a value and links the error to the input for screen readers', async () => {
    const { user, slot, value, save, onSubmit } = setup();
    await user.selectOptions(slot, 'after_lunch');
    await save();

    expect(await screen.findByText('Please enter a glucose value.')).toBeInTheDocument();
    expect(value).toHaveAttribute('aria-invalid', 'true');
    expect(value).toHaveAccessibleDescription(/Please enter a glucose value\./);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each(['39', '601', '120.5', 'abc'])('rejects %s as outside 40-600 or not a whole number', async (input) => {
    const { user, slot, value, save, onSubmit } = setup();
    await user.selectOptions(slot, 'after_lunch');
    await user.type(value, input);
    await save();

    expect(await screen.findByText('Value must be between 40 and 600 mg/dl.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects a future date', async () => {
    const { user, date, slot, value, save, onSubmit } = setup();
    fireEvent.change(date, { target: { value: '2026-10-16' } });
    await user.selectOptions(slot, 'after_lunch');
    await user.type(value, '120');
    await save();

    expect(await screen.findByText('Date cannot be in the future.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('asks for a time slot', async () => {
    const { user, value, save } = setup();
    await user.type(value, '120');
    await save();
    expect(await screen.findByText('Please choose a time slot.')).toBeInTheDocument();
  });

  it('submits a valid reading as a number', async () => {
    const { user, slot, value, save, onSubmit } = setup();
    await user.selectOptions(slot, 'after_lunch');
    await user.type(value, '142');
    await save();

    expect(onSubmit).toHaveBeenCalledWith({ date: TODAY, slot: 'after_lunch', value: 142 });
  });

  it('shows the server duplicate-slot message under the slot field', async () => {
    const message = 'You already have an After lunch reading for this date.';
    const { user, slot, value, save } = setup({ onSubmit: vi.fn().mockRejectedValue(new ApiError(409, message, 'slot')) });
    await user.selectOptions(slot, 'after_lunch');
    await user.type(value, '150');
    await save();

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(slot).toHaveAttribute('aria-invalid', 'true');
  });

  it('shows the server 4-per-day message under the date field', async () => {
    const message = 'You can add only 4 readings per day.';
    const { user, date, slot, value, save } = setup({ onSubmit: vi.fn().mockRejectedValue(new ApiError(409, message, 'date')) });
    await user.selectOptions(slot, 'after_dinner');
    await user.type(value, '150');
    await save();

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(date).toHaveAttribute('aria-invalid', 'true');
  });

  it('fills in an existing reading when editing', () => {
    setup({ initial: { date: '2026-10-10', slot: 'after_dinner', value: 160 }, submitLabel: 'Save changes' });
    expect(screen.getByLabelText(/glucose value/i)).toHaveValue('160');
    expect(screen.getByLabelText(/time of day/i)).toHaveValue('after_dinner');
    expect(screen.getByLabelText(/^date$/i)).toHaveValue('2026-10-10');
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeInTheDocument();
  });
});
