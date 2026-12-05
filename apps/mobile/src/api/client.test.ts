import { setTokenProvider } from './auth-token';
import { ApiError, REQUEST_TIMEOUT_MS, request, toQueryString } from './client';

const fetchMock = jest.fn();
globalThis.fetch = fetchMock as unknown as typeof fetch;

function respond(status: number, body?: unknown) {
  fetchMock.mockResolvedValueOnce({
    ok: status >= 200 && status < 300,
    status,
    text: () => Promise.resolve(body === undefined ? '' : JSON.stringify(body)),
  });
}

beforeEach(() => {
  fetchMock.mockReset();
  setTokenProvider(null);
});

describe('API client', () => {
  it('CONFLICT-01: sends the version the screen showed in If-Match', async () => {
    respond(200, { id: 'c1', version: 4 });
    await request('POST', '/cards/c1/trash', { version: 3 });
    const [, init] = fetchMock.mock.calls[0];
    expect(init.method).toBe('POST');
    expect(init.headers['If-Match']).toBe('"3"');
    expect(init.body).toBeUndefined();
  });

  it('sends no If-Match on reads', async () => {
    respond(200, { items: [], nextCursor: null });
    await request('GET', '/cards');
    expect(fetchMock.mock.calls[0][1].headers['If-Match']).toBeUndefined();
  });

  it('READ-05: repeats tag ids in the query string and leaves out empty values', () => {
    expect(toQueryString({ q: '', tag: ['a', 'b'], cursor: undefined })).toBe(
      '?tag=a&tag=b',
    );
    expect(toQueryString({ q: 'xin chào' })).toBe('?q=xin%20ch%C3%A0o');
  });

  it('CARD-08: a 409 CardChanged becomes an ApiError with that code', async () => {
    respond(409, { error: 'CardChanged', message: 'Card c1 was changed meanwhile' });
    const error = await request('PUT', '/cards/c1', { version: 1 }).catch(
      (e: unknown) => e,
    );
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409, code: 'CardChanged' });
  });

  it("a non-domain error (Nest's 400 \"Bad Request\") gets a technical code", async () => {
    respond(400, { statusCode: 400, error: 'Bad Request', message: ['x'] });
    await expect(request('POST', '/cards', { body: {} })).rejects.toMatchObject({
      code: 'Http400',
    });
  });

  it('no answer from the server → code Network', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Network request failed'));
    await expect(request('GET', '/cards')).rejects.toMatchObject({
      status: 0,
      code: 'Network',
    });
  });

  it('no answer within 15 s → the request is aborted with code Network', async () => {
    jest.useFakeTimers();
    try {
      fetchMock.mockImplementationOnce(
        (_url: string, init: RequestInit) =>
          new Promise((_, reject) =>
            init.signal!.addEventListener('abort', () =>
              reject(new DOMException('Aborted', 'AbortError')),
            ),
          ),
      );
      const result = request('GET', '/cards').catch((e: unknown) => e);
      expect(REQUEST_TIMEOUT_MS).toBe(15_000);
      await jest.advanceTimersByTimeAsync(14_999);
      expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(false);
      await jest.advanceTimersByTimeAsync(1);
      expect(await result).toMatchObject({ status: 0, code: 'Network' });
    } finally {
      jest.useRealTimers();
    }
  });

  it("a non-JSON error body (a proxy's HTML 502) → code Http502", async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 502,
      text: () => Promise.resolve('<html><body>Bad Gateway</body></html>'),
    });
    const error = await request('GET', '/cards').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 502, code: 'Http502' });
  });

  it('signed in (ADR-019) → every call sends Authorization: Bearer <token>', async () => {
    setTokenProvider(async () => 'token-1');
    respond(200, { items: [] });
    await request('GET', '/cards');
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer token-1');
  });

  it('ID-01: signed out → no Authorization header', async () => {
    respond(200, { items: [] });
    await request('GET', '/cards');
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined();
  });

  it('a 401 (ADR-019) gets a fresh token from Firebase and the call is tried once more', async () => {
    const provider = jest.fn(async (force: boolean) => (force ? 'fresh' : 'expired'));
    setTokenProvider(provider);
    respond(401, { error: 'NotSignedIn', message: 'token expired' });
    respond(200, { username: 'minh' });
    await expect(request('GET', '/me')).resolves.toEqual({ username: 'minh' });
    expect(provider).toHaveBeenLastCalledWith(true);
    expect(fetchMock.mock.calls[1][1].headers.Authorization).toBe('Bearer fresh');
  });

  it('a second 401 (ADR-019) is returned, not retried forever', async () => {
    setTokenProvider(async () => 'bad');
    respond(401, { error: 'NotSignedIn', message: 'no' });
    respond(401, { error: 'NotSignedIn', message: 'no' });
    await expect(request('GET', '/me')).rejects.toMatchObject({ status: 401, code: 'NotSignedIn' });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
