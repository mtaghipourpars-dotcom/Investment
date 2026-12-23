'use client';

import { auth } from './firebase';

/**
 * Fetches a same-origin API endpoint with the current Firebase ID token
 * attached as an Authorization: Bearer header (token stays strictly in memory).
 */
export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers || {});
  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const token = await currentUser.getIdToken();
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
    } catch {
      // Let the server return 401 cleanly
    }
  }
  return fetch(input, { ...init, headers });
}
