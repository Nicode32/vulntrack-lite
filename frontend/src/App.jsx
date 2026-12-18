import { useState } from 'react';
import { useFindings } from './hooks/useFindings';
import SummaryCards from './components/SummaryCards';
import FindingForm from './components/FindingForm';
import FilterBar from './components/FilterBar';
import FindingList from './components/FindingList';

const NO_FILTERS = { search: '', severity: '', status: '' };

// The whole page. It owns the "what is the user doing right now" state
// (filters, which finding is being edited) and passes data down to the
// components. All server work happens inside the useFindings hook.
export default function App() {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [editing, setEditing] = useState(null); // the finding being edited, or null
  const [busyId, setBusyId] = useState(null); // disables a row's buttons while it saves
  const [actionError, setActionError] = useState('');
  const { findings, summary, loading, error, reload, add, update, remove } = useFindings(filters);

  const hasFilters = Boolean(filters.search || filters.severity || filters.status);

  // Runs a row action (fix/reopen/delete) and shows any error in a banner
  const runRowAction = async (id, action) => {
    setBusyId(id);
    setActionError('');
    try {
      await action();
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleStatus = (f) =>
    runRowAction(f._id, () => update(f._id, { status: f.status === 'Open' ? 'Fixed' : 'Open' }));

  const handleDelete = (f) => {
    if (!window.confirm(`Delete "${f.title}"? This cannot be undone.`)) return;
    if (editing?._id === f._id) setEditing(null); // don't keep editing a deleted finding
    runRowAction(f._id, () => remove(f._id));
  };

  const handleSaveEdit = async (changes) => {
    await update(editing._id, changes);
    setEditing(null);
  };

  return (
    <div className="app">
      <header className="app-header">
        <div>
          <h1>VulnTrack Lite</h1>
          <p className="muted">Track security findings from discovery to fix.</p>
        </div>
      </header>

      {error && (
        <div className="banner error" role="alert">
          {error}{' '}
          <button type="button" className="btn small" onClick={reload}>Try again</button>
        </div>
      )}
      {actionError && (
        <div className="banner error" role="alert">
          {actionError}{' '}
          <button type="button" className="btn link" onClick={() => setActionError('')}>Dismiss</button>
        </div>
      )}

      <SummaryCards summary={summary} />

      <main className="layout">
        <aside>
          {/* key makes React start a fresh form when switching between add/edit */}
          {editing ? (
            <FindingForm key={editing._id} initial={editing} onSubmit={handleSaveEdit}
              onCancel={() => setEditing(null)} />
          ) : (
            <FindingForm key="new" onSubmit={add} />
          )}
        </aside>

        <section className="panel" aria-labelledby="list-title">
          <div className="list-header">
            <h2 id="list-title">Findings</h2>
            {loading && <span className="muted" role="status">Loading…</span>}
          </div>
          <FilterBar filters={filters} onChange={setFilters} />
          <FindingList findings={findings} loading={loading} hasFilters={hasFilters}
            busyId={busyId} onToggleStatus={handleToggleStatus} onEdit={setEditing}
            onDelete={handleDelete} />
        </section>
      </main>
    </div>
  );
}
