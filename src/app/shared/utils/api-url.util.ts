import { environment } from '../../../environments/environment';

/**
 * Checks whether the request URL targets our backend API so auth headers
 * and token-refresh handling are never sent to third-party origins (e.g. Cloudinary).
 */
export function isBackendApiRequest(url: string): boolean {
  if (url.startsWith('/') && !url.startsWith('//')) {
    return true;
  }
  const apiUrl = environment.apiUrl?.replace(/\/+$/, '');
  if (!apiUrl) {
    return false;
  }
  return url === apiUrl || url.startsWith(`${apiUrl}/`);
}
