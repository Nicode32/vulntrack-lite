import { useCallback, useEffect, useRef, useState } from 'react';
import * as api from '../api/findings';

// Keeps the list of findings and the summary counts in sync with the backend.
// Components call add / update / remove; this hook talks to the API and then
// reloads, so what you see always matches what is in the database.
export function useFindings(filters) {
  const [findings, setFindings] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Counts every load we start. If filters change quickly (fast typing),
  // an older, slower reply could arrive last and overwrite newer results.
  // We only keep the reply whose number is still the latest.
  const latestLoad = useRef(0);

  const { severity, status, search } = filters;

  const reload = useCallback(async () => {
    const loadId = ++latestLoad.current;
    setLoading(true);
    try {
      const [list, counts] = await Promise.all([
        api.listFindings({ severity, status, search }),
        api.getSummary(),
      ]);
      if (loadId !== latestLoad.current) return; // a newer load has started
      setFindings(list);
      setSummary(counts);
      setError('');
    } catch (err) {
      if (loadId !== latestLoad.current) return;
      setError(err.message);
    } finally {
      if (loadId === latestLoad.current) setLoading(false);
    }
  }, [severity, status, search]);

  useEffect(() => {
    reload();
  }, [reload]);

  // Each action throws on failure, so the caller (e.g. the form) can show
  // the error right where the user is looking.
  const add = async (finding) => {
    await api.createFinding(finding);
    await reload();
  };

  const update = async (id, changes) => {
    await api.updateFinding(id, changes);
    await reload();
  };

  const remove = async (id) => {
    await api.deleteFinding(id);
    await reload();
  };

  return { findings, summary, loading, error, reload, add, update, remove };
}
