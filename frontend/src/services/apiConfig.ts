/**
 * Centralized API configuration and URL builder for AeroMarine SpillGuard.
 * Supports:
 * - Direct cross-origin API calls when VITE_API_BASE_URL is set (e.g. Render backend)
 * - Relative /api routes when proxying via Vercel rewrites or Vite dev server
 */

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

/**
 * Returns a fully qualified API endpoint URL based on environment configuration.
 * @param path Endpoint path, e.g. '/api/reports/export' or 'api/health'
 */
export function getApiUrl(path: string): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return API_BASE_URL ? `${API_BASE_URL}${cleanPath}` : cleanPath;
}
