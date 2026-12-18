import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import * as api from './api/findings';

// Replace the real API calls with fakes; ApiError stays real.
vi.mock('./api/findings', async (importOriginal) => ({
  ...(await importOriginal()),
  listFindings: vi.fn(),
  getSummary: vi.fn(),
  createFinding: vi.fn(),
  updateFinding: vi.fn(),
  deleteFinding: vi.fn(),
}));

const sample = [
  { _id: 'a1', title: 'SQL injection in login', severity: 'Critical', status: 'Open',
    affectedAsset: 'auth-service', description: '', createdAt: '2026-12-17T10:00:00Z' },
  { _id: 'b2', title: 'Verbose error pages', severity: 'Low', status: 'Fixed',
    affectedAsset: 'web', description: 'Stack traces shown', createdAt: '2026-12-16T10:00:00Z' },
];
const summary = { total: 2, open: 1, fixed: 1, openBySeverity: { Low: 0, Medium: 0, High: 0, Critical: 1 } };

beforeEach(() => {
  vi.resetAllMocks();
  api.listFindings.mockResolvedValue(sample);
  api.getSummary.mockResolvedValue(summary);
});

describe('<App />', () => {
  it('loads and shows findings and the summary', async () => {
    render(<App />);
    expect(await screen.findByText('SQL injection in login')).toBeInTheDocument();
    expect(screen.getByText('Verbose error pages')).toBeInTheDocument();
    expect(screen.getByText('of 2 total')).toBeInTheDocument();
  });

  it('creates a finding and reloads the list', async () => {
    api.createFinding.mockResolvedValue({ _id: 'c3' });
    render(<App />);
    await screen.findByText('SQL injection in login');

    await userEvent.type(screen.getByLabelText('Title'), 'Open S3 bucket');
    await userEvent.type(screen.getByLabelText('Affected asset'), 'storage');
    await userEvent.click(screen.getByRole('button', { name: 'Add finding' }));

    expect(api.createFinding).toHaveBeenCalledWith(expect.objectContaining({ title: 'Open S3 bucket' }));
    await waitFor(() => expect(api.listFindings).toHaveBeenCalledTimes(2));
  });

  it('marks an open finding as fixed', async () => {
    api.updateFinding.mockResolvedValue({});
    render(<App />);
    const row = (await screen.findByText('SQL injection in login')).closest('li');

    await userEvent.click(within(row).getByRole('button', { name: 'Mark fixed' }));
    expect(api.updateFinding).toHaveBeenCalledWith('a1', { status: 'Fixed' });
  });

  it('asks before deleting, and does nothing if the user says no', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(<App />);
    await screen.findByText('SQL injection in login');

    await userEvent.click(screen.getByRole('button', { name: 'Delete SQL injection in login' }));
    expect(confirm).toHaveBeenCalled();
    expect(api.deleteFinding).not.toHaveBeenCalled();

    confirm.mockReturnValue(true);
    api.deleteFinding.mockResolvedValue({});
    await userEvent.click(screen.getByRole('button', { name: 'Delete SQL injection in login' }));
    expect(api.deleteFinding).toHaveBeenCalledWith('a1');
  });

  it('opens the edit form with the finding filled in', async () => {
    render(<App />);
    const row = (await screen.findByText('Verbose error pages')).closest('li');
    await userEvent.click(within(row).getByRole('button', { name: 'Edit' }));

    expect(screen.getByRole('heading', { name: 'Edit finding' })).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveValue('Verbose error pages');
  });

  it('sends the chosen filter to the API', async () => {
    render(<App />);
    await screen.findByText('SQL injection in login');
    await userEvent.selectOptions(screen.getByLabelText('Filter by severity'), 'Critical');
    await waitFor(() =>
      expect(api.listFindings).toHaveBeenLastCalledWith({ severity: 'Critical', status: '', search: '' })
    );
  });

  it('shows an error banner with a retry button when loading fails', async () => {
    api.listFindings.mockRejectedValueOnce(new api.ApiError('Cannot reach the server. Is the backend running?', 0));
    render(<App />);
    expect(await screen.findByText(/Cannot reach the server/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('SQL injection in login')).toBeInTheDocument();
  });

  it('shows a helpful message when nothing matches the filters', async () => {
    render(<App />);
    await screen.findByText('SQL injection in login');
    api.listFindings.mockResolvedValue([]);
    await userEvent.selectOptions(screen.getByLabelText('Filter by status'), 'Fixed');
    expect(await screen.findByText('No findings match these filters.')).toBeInTheDocument();
  });
});
