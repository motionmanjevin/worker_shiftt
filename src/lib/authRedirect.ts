/**
 * Deep link used as Supabase emailRedirectTo after signup confirmation.
 * Use the custom scheme (not Linking.createURL / exp://) so redirects are
 * allowlisted in Supabase and do not fall back to Site URL (e.g. localhost:3000).
 */
export function getAuthRedirectUrl(): string {
  return 'workershift://auth/callback';
}

/** Parse access/refresh tokens or PKCE code from a confirmation deep link. */
export function parseAuthCallbackParams(url: string): {
  access_token?: string;
  refresh_token?: string;
  code?: string;
  error?: string;
  error_description?: string;
} {
  const params: Record<string, string> = {};
  const query = url.includes('?') ? url.split('?')[1]?.split('#')[0] ?? '' : '';
  const hash = url.includes('#') ? url.split('#')[1] ?? '' : '';

  for (const part of [query, hash]) {
    if (!part) continue;
    for (const pair of part.split('&')) {
      const [rawKey, rawVal] = pair.split('=');
      if (!rawKey) continue;
      params[decodeURIComponent(rawKey)] = decodeURIComponent(rawVal ?? '');
    }
  }

  return {
    access_token: params.access_token,
    refresh_token: params.refresh_token,
    code: params.code,
    error: params.error,
    error_description: params.error_description,
  };
}
