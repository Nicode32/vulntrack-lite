import { describe, it, expect, vi, afterEach } from 'vitest';
import { listFindings, createFinding, ApiError } from './findings';

// Replaces the browser's fetch with a fake that returns what we tell it to
function mockFetch(status, body) {
  const fn = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: () => (body === undefined ? Promise.reject(new Error('not json')) : Promise.resolve(body)),
  });
  vi.stubGlobal('fetch', fn);
  return fn;
}

afterEach(() => vi.unstubAllGlobals());

describe('api/findings', () => {
  it('only puts non-empty filters in the URL', async () => {
    const fetch = mockFetch(200, []);
    await listFindings({ severity: 'High', status: '', search: '  sql  ' });
    expect(fetch.mock.calls[0][0]).toBe('/api/findings?severity=High&search=sql');
  });

  it('sends JSON when creating', async () => {
    const fetch = mockFetch(201, { _id: '1' });
    await createFinding({ title: 'x' });
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe('/api/findings');
    expect(options.method).toBe('POST');
    expect(JSON.parse(options.body)).toEqual({ title: 'x' });
  });

  it('turns a 400 reply into an ApiError with field errors', async () => {
    mockFetch(400, { message: 'Validation failed', errors: [{ field: 'title', message: 'Title is required' }] });
    const err = await createFinding({}).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(400);
    expect(err.fieldErrors).toEqual([{ field: 'title', message: 'Title is required' }]);
  });

  it('handles an error reply that is not JSON', async () => {
    mockFetch(502, undefined);
    await expect(listFindings()).rejects.toThrow('Request failed (502)');
  });

  it('gives a clear message when the server cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(listFindings()).rejects.toThrow('Cannot reach the server. Is the backend running?');
  });
});
