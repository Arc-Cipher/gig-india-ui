const rawBackendUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ?? '';

export const BACKEND_URL = rawBackendUrl.replace(/\/+$/, '');
export const API_BASE_URL = BACKEND_URL ? `${BACKEND_URL}/api` : '/api';
export const WS_ENDPOINT = BACKEND_URL ? `${BACKEND_URL}/ws` : '/ws';

export function resolveBackendUrl(path: string): string {
  if (!path) return path;
  if (/^(https?:|data:|blob:)/i.test(path)) {
    return path;
  }
  return BACKEND_URL && path.startsWith('/') ? `${BACKEND_URL}${path}` : path;
}
