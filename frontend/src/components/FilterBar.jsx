import { useEffect, useState } from 'react';
import { SEVERITIES, STATUSES } from '../constants';

// Search box + severity and status dropdowns above the list.
// The search waits until the user pauses typing for 300 ms ("debounce"),
// so we don't send one request per key press.
export default function FilterBar({ filters, onChange }) {
  const [searchText, setSearchText] = useState(filters.search);

  useEffect(() => {
    if (searchText === filters.search) return;
    const timer = setTimeout(() => onChange({ ...filters, search: searchText }), 300);
    return () => clearTimeout(timer); // user typed again: restart the wait
  }, [searchText, filters, onChange]);

  const setField = (e) => onChange({ ...filters, [e.target.name]: e.target.value });
  const hasFilters = filters.search || filters.severity || filters.status;

  return (
    <div className="filter-bar" role="search">
      <input type="search" aria-label="Search findings" placeholder="Search title or asset…"
        value={searchText} onChange={(e) => setSearchText(e.target.value)} maxLength={100} />
      <select name="severity" aria-label="Filter by severity" value={filters.severity} onChange={setField}>
        <option value="">All severities</option>
        {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      <select name="status" aria-label="Filter by status" value={filters.status} onChange={setField}>
        <option value="">All statuses</option>
        {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      {hasFilters && (
        <button type="button" className="btn link" onClick={() => {
          setSearchText('');
          onChange({ search: '', severity: '', status: '' });
        }}>
          Clear
        </button>
      )}
    </div>
  );
}
