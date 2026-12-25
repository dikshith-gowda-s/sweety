import { useState } from 'react';
import { SLOTS } from '../lib/glucose.js';
import { validateReadingForm } from '../lib/readingRules.js';
import { TextField } from './TextField.jsx';
import { SelectField } from './SelectField.jsx';

const focusFirstInvalid = (form) => setTimeout(() => form?.querySelector('[aria-invalid="true"]')?.focus());

export function ReadingForm({ initial = {}, today, onSubmit, onCancel, submitLabel = 'Save reading' }) {
  const [values, setValues] = useState({
    date: initial.date ?? today,
    slot: initial.slot ?? '',
    value: initial.value != null ? String(initial.value) : '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (key) => (e) => {
    const next = e.target.value;
    setValues((prev) => ({ ...prev, [key]: next }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setFormError('');
  };

  async function handleSubmit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const found = validateReadingForm(values, today);
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length > 0) {
      focusFirstInvalid(form);
      return;
    }
    setBusy(true);
    try {
      await onSubmit({ date: values.date, slot: values.slot, value: Number(values.value) });
    } catch (err) {
      // Server rules (one per slot, 4 per day) come back with the field they belong to.
      if (err.field) {
        setErrors({ [err.field]: err.message });
        focusFirstInvalid(form);
      } else {
        setFormError(err.message);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      {formError && <div className="alert alert--error" role="alert">{formError}</div>}
      <TextField label="Date" type="date" max={today} value={values.date} onChange={update('date')} error={errors.date} />
      <SelectField label="Time of day" value={values.slot} onChange={update('slot')} error={errors.slot}>
        <option value="">Choose a time</option>
        {SLOTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
      </SelectField>
      <TextField
        label="Glucose value (mg/dl)"
        inputMode="numeric"
        autoComplete="off"
        placeholder="e.g. 110"
        hint="A whole number between 40 and 600."
        value={values.value}
        onChange={update('value')}
        error={errors.value}
        data-autofocus
        action={<span className="input-suffix" aria-hidden="true">mg/dl</span>}
      />
      <div className="form__actions">
        {onCancel && <button type="button" className="btn btn--ghost" onClick={onCancel}>Cancel</button>}
        <button type="submit" className="btn btn--primary" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>
      </div>
    </form>
  );
}
