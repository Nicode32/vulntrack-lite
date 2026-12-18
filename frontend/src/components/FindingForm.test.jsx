import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FindingForm, { validate } from './FindingForm';
import { ApiError } from '../api/findings';

describe('validate()', () => {
  const ok = { title: 'XSS', affectedAsset: 'web', severity: 'High', description: '' };

  it('accepts a valid finding', () => {
    expect(validate(ok)).toEqual({});
  });

  it('treats spaces-only text as empty', () => {
    expect(validate({ ...ok, title: '   ', affectedAsset: ' ' })).toEqual({
      title: 'Title is required',
      affectedAsset: 'Affected asset is required',
    });
  });

  it('rejects text that is too long and an unknown severity', () => {
    const errors = validate({ ...ok, title: 'a'.repeat(121), severity: 'Huge', description: 'd'.repeat(2001) });
    expect(Object.keys(errors).sort()).toEqual(['description', 'severity', 'title']);
  });
});

describe('<FindingForm />', () => {
  it('shows errors and does not submit when required fields are empty', async () => {
    const onSubmit = vi.fn();
    render(<FindingForm onSubmit={onSubmit} />);

    await userEvent.click(screen.getByRole('button', { name: 'Add finding' }));

    expect(screen.getByText('Title is required')).toBeInTheDocument();
    expect(screen.getByText('Affected asset is required')).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveAttribute('aria-invalid', 'true');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits trimmed values and clears the form afterwards', async () => {
    const onSubmit = vi.fn().mockResolvedValue();
    render(<FindingForm onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText('Title'), '  Open redirect  ');
    await userEvent.type(screen.getByLabelText('Affected asset'), 'web-app');
    await userEvent.selectOptions(screen.getByLabelText('Severity'), 'Critical');
    await userEvent.click(screen.getByRole('button', { name: 'Add finding' }));

    expect(onSubmit).toHaveBeenCalledWith({
      title: 'Open redirect', affectedAsset: 'web-app', severity: 'Critical', description: '',
    });
    expect(screen.getByLabelText('Title')).toHaveValue('');
  });

  it('shows the server error next to the right field and keeps what the user typed', async () => {
    const onSubmit = vi.fn().mockRejectedValue(
      new ApiError('Validation failed', 400, [{ field: 'title', message: 'Title rejected by server' }])
    );
    render(<FindingForm onSubmit={onSubmit} />);

    await userEvent.type(screen.getByLabelText('Title'), 'Something');
    await userEvent.type(screen.getByLabelText('Affected asset'), 'api');
    await userEvent.click(screen.getByRole('button', { name: 'Add finding' }));

    expect(await screen.findByText('Title rejected by server')).toBeInTheDocument();
    expect(screen.getByText('Validation failed')).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveValue('Something');
  });

  it('pre-fills values in edit mode and can be cancelled', async () => {
    const onCancel = vi.fn();
    const finding = { _id: '1', title: 'Weak TLS', affectedAsset: 'gw', severity: 'Low', description: 'old' };
    render(<FindingForm initial={finding} onSubmit={vi.fn()} onCancel={onCancel} />);

    expect(screen.getByRole('heading', { name: 'Edit finding' })).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveValue('Weak TLS');
    expect(screen.getByLabelText('Severity')).toHaveValue('Low');

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalled();
  });
});
