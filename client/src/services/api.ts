export const token = () => localStorage.getItem('token');

export function payload() {
  try {
    return JSON.parse(atob(token()!.split('.')[1])) as {
      unique_name?: string;
      name?: string;
      role?: string;
      userId?: string;
      nameid?: string;
      sub?: string;
    };
  } catch {
    return null;
  }
}

export const username = () => payload()?.unique_name ?? payload()?.name ?? null;
export const isAdmin = () => String(payload()?.role ?? '').toLowerCase() === 'admin';

export async function request<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set('Content-Type', 'application/json');
  if (token()) headers.set('Authorization', `Bearer ${token()}`);
  const response = await fetch(url, { ...init, headers });
  if (!response.ok) {
    const text = await response.text();
    let message = text || `Request failed (${response.status})`;
    try {
      const body = JSON.parse(text);
      message = body.detail ?? body.message ?? body.title ?? body;
    } catch {
      // Plain text response.
    }
    throw new Error(String(message));
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const json = (method: string, body?: unknown): RequestInit => ({
  method,
  ...(body === undefined ? {} : { body: JSON.stringify(body) }),
});
