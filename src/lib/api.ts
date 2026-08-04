const apiUrl = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, '');

export const isApiConfigured =
  apiUrl.length > 0 &&
  !apiUrl.includes('your-api') &&
  (apiUrl.startsWith('http://') || apiUrl.startsWith('https://'));

export function getApiBaseUrl() {
  return apiUrl;
}

type RequestOptions = {
  method?: 'GET' | 'POST';
  body?: unknown;
  signal?: AbortSignal;
};

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (!isApiConfigured) {
    throw new Error('API URL is not configured');
  }

  const response = await fetch(`${apiUrl}${path}`, {
    method: options.method ?? 'GET',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: options.signal,
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`API ${response.status}: ${text || response.statusText}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export async function pingApi(): Promise<boolean> {
  if (!isApiConfigured) return false;
  try {
    await apiRequest('/api/health');
    return true;
  } catch {
    return false;
  }
}
