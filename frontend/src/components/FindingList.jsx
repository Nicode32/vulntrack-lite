// The list of findings. Each one shows its severity, status and asset,
// with buttons to mark it fixed / reopen it, edit it, or delete it.
export default function FindingList({ findings, loading, hasFilters, onToggleStatus, onEdit, onDelete, busyId }) {
  if (!loading && findings.length === 0) {
    return (
      <p className="empty">
        {hasFilters ? 'No findings match these filters.' : 'No findings yet. Report the first one using the form.'}
      </p>
    );
  }

  return (
    <ul className="finding-list" aria-busy={loading}>
      {findings.map((f) => {
        const busy = busyId === f._id;
        return (
          <li key={f._id} className={`finding ${f.status === 'Fixed' ? 'is-fixed' : ''}`}>
            <div className="finding-head">
              <span className={`badge sev-${f.severity.toLowerCase()}`}>{f.severity}</span>
              <h3>{f.title}</h3>
              <span className={`status status-${f.status.toLowerCase()}`}>{f.status}</span>
            </div>
            <p className="finding-meta">
              <span className="asset">{f.affectedAsset}</span>
              {' · '}reported {new Date(f.createdAt).toLocaleDateString()}
            </p>
            {f.description && <p className="finding-desc">{f.description}</p>}
            <div className="finding-actions">
              <button type="button" className="btn small" disabled={busy}
                onClick={() => onToggleStatus(f)}>
                {f.status === 'Open' ? 'Mark fixed' : 'Reopen'}
              </button>
              <button type="button" className="btn small" disabled={busy} onClick={() => onEdit(f)}>
                Edit
              </button>
              <button type="button" className="btn small danger" disabled={busy}
                onClick={() => onDelete(f)} aria-label={`Delete ${f.title}`}>
                Delete
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
