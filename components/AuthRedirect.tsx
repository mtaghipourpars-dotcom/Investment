'use client';

import { useEffect } from 'react';

export default function AuthRedirect({ to = '/login' }: { to?: string }) {
  useEffect(() => {
    fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' })
      .catch(() => {})
      .finally(() => {
        window.location.replace(to);
      });
  }, [to]);

  return null;
}
