// Every call to the backend goes through this file, so the rest of the app
// never has to think about URLs, JSON or HTTP status codes.

const BASE = '/api/findings'; // Vite forwards /api to the backend (see vite.config.js)

// An error that also carries the backend's per-field messages, e.g.
// [{ field: 'title', message: 'Title is required' }], so forms can show them.
export class ApiError extends Error {
  constructor(message, status, fieldErrors = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

// Sends a request and returns the JSON reply.
// Throws an ApiError for network problems and for any non-2xx answer.
async function request(path = '', options = {}) {
  let res;
  try {
    res = await fetch(BASE + path, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    // fetch itself only fails when the server can't be reached at all
    throw new ApiError('Cannot reach the server. Is the backend running?', 0);
  }

  // Some failures (e.g. a proxy error page) are not JSON, so read safely.
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new ApiError(
      data?.message || `Request failed (${res.status})`,
      res.status,
      data?.errors || []
    );
  }
  return data;
}

// Builds "?severity=High&search=xss", leaving out empty filters.
function toQuery(filters = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value && String(value).trim()) params.set(key, String(value).trim());
  }
  const text = params.toString();
  return text ? `?${text}` : '';
}

export const listFindings = (filters) => request(toQuery(filters));
export const getSummary = () => request('/summary');
export const createFinding = (finding) =>
  request('', { method: 'POST', body: JSON.stringify(finding) });
export const updateFinding = (id, changes) =>
  request(`/${id}`, { method: 'PUT', body: JSON.stringify(changes) });
export const deleteFinding = (id) => request(`/${id}`, { method: 'DELETE' });
