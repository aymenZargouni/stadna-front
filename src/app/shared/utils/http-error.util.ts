/** Normalize Spring / Angular Http failure into a user-facing string. */
export function httpErrorMessage(err: unknown, fallback: string): string {
  if (err == null || typeof err !== 'object') {
    return fallback;
  }

  const e = err as {
    error?: unknown;
    status?: number;
    statusText?: string;
    message?: string;
  };

  const body = e.error;

  if (typeof body === 'string') {
    const t = body.trim();
    if (t) {
      try {
        const parsed = JSON.parse(t) as { message?: string; detail?: string };
        if (typeof parsed?.message === 'string') return parsed.message;
        if (typeof parsed?.detail === 'string') return parsed.detail;
      } catch {
        if (t.length < 400) return t;
      }
    }
  }

  if (body && typeof body === 'object' && !Array.isArray(body)) {
    const o = body as Record<string, unknown>;
    if (typeof o['message'] === 'string') return o['message'];
    if (typeof o['detail'] === 'string') return o['detail'];
    if (Array.isArray(o['errors'])) {
      const parts = (o['errors'] as unknown[])
        .map((x) => (typeof x === 'string' ? x : JSON.stringify(x)))
        .filter(Boolean);
      if (parts.length) return parts.join(' ');
    }
  }

  const status = e.status;
  if (status === 401) return 'Invalid username or password.';
  if (status === 403) return 'You do not have permission for this action.';
  if (status === 404) return 'Not found.';
  if (status === 400) return fallback;
  if (status === 0 || status == null) return 'Network error. Check that the API is running and CORS is configured.';

  const st = e.statusText?.trim();
  if (st && st !== 'Unknown Error' && st !== 'OK') return st;

  if (typeof e.message === 'string' && e.message.startsWith('Http failure')) {
    return fallback;
  }

  return fallback;
}
