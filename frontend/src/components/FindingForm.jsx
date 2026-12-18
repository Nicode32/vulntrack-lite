import { useState } from 'react';
import { SEVERITIES } from '../constants';

const EMPTY = { title: '', affectedAsset: '', severity: 'Medium', description: '' };

// Quick checks in the browser so the user gets instant feedback.
// The backend checks the same rules again (never trust the browser alone).
export function validate(values) {
  const errors = {};
  if (!values.title.trim()) errors.title = 'Title is required';
  else if (values.title.trim().length > 120) errors.title = 'Title must be 120 characters or less';

  if (!values.affectedAsset.trim()) errors.affectedAsset = 'Affected asset is required';
  else if (values.affectedAsset.trim().length > 120)
    errors.affectedAsset = 'Affected asset must be 120 characters or less';

  if (!SEVERITIES.includes(values.severity)) errors.severity = 'Pick a severity';

  if (values.description.trim().length > 2000)
    errors.description = 'Description must be 2000 characters or less';
  return errors;
}

// One form for both "add" and "edit".
//   initial  - the finding being edited, or nothing for a new one
//   onSubmit - async function that saves; if it throws, we show the error
//   onCancel - only given in edit mode
export default function FindingForm({ initial, onSubmit, onCancel }) {
  const isEdit = Boolean(initial);
  const [values, setValues] = useState(() =>
    initial
      ? {
          title: initial.title,
          affectedAsset: initial.affectedAsset,
          severity: initial.severity,
          description: initial.description || '',
        }
      : EMPTY
  );
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((errs) => ({ ...errs, [name]: undefined })); // clear that field's error while typing
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      await onSubmit({
        title: values.title.trim(),
        affectedAsset: values.affectedAsset.trim(),
        severity: values.severity,
        description: values.description.trim(),
      });
      if (!isEdit) setValues(EMPTY); // ready for the next one
    } catch (err) {
      // Show the server's per-field messages next to the right inputs
      const serverErrors = {};
      for (const { field, message } of err.fieldErrors || []) {
        serverErrors[field] ??= message;
      }
      setErrors(serverErrors);
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  // Small helper so every input gets its label, error text and aria wiring the same way
  const fieldError = (name) =>
    errors[name] ? (
      <p className="field-error" id={`${name}-error`} role="alert">
        {errors[name]}
      </p>
    ) : null;
  const aria = (name) => ({
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
  });

  return (
    <form className="panel finding-form" onSubmit={handleSubmit} noValidate>
      <h2>{isEdit ? 'Edit finding' : 'Report a finding'}</h2>

      <label htmlFor="title">Title</label>
      <input id="title" name="title" value={values.title} onChange={handleChange}
        placeholder="e.g. SQL injection in login form" maxLength={120} {...aria('title')} />
      {fieldError('title')}

      <label htmlFor="affectedAsset">Affected asset</label>
      <input id="affectedAsset" name="affectedAsset" value={values.affectedAsset}
        onChange={handleChange} placeholder="e.g. auth-service" maxLength={120}
        {...aria('affectedAsset')} />
      {fieldError('affectedAsset')}

      <label htmlFor="severity">Severity</label>
      <select id="severity" name="severity" value={values.severity} onChange={handleChange}
        {...aria('severity')}>
        {SEVERITIES.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
      {fieldError('severity')}

      <label htmlFor="description">
        Description <span className="muted">(optional)</span>
      </label>
      <textarea id="description" name="description" rows={4} value={values.description}
        onChange={handleChange} placeholder="How to reproduce, impact, suggested fix…"
        maxLength={2000} {...aria('description')} />
      {fieldError('description')}

      {formError && <p className="form-error" role="alert">{formError}</p>}

      <div className="form-actions">
        <button type="submit" className="btn primary" disabled={saving}>
          {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add finding'}
        </button>
        {isEdit && (
          <button type="button" className="btn" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
