'use client';

import React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAuth } from './AuthContext';
import LoginPage from './LoginPage';
import AccessDeniedView from './AccessDeniedView';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import { routeToPageId } from '@/lib/access-policy';

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const {
    authReady,
    loadingSession,
    firebaseUser,
    authorized,
    denialReason,
    isPrimaryAdmin,
    canAccessPage,
  } = useAuth();
  const pathname = usePathname() || '/';
  const router = useRouter();

  if (!authReady || (firebaseUser && loadingSession && !authorized)) {
    return (
      <div className="uam-screen">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--ts)' }}>
          <Loader2 size={18} className="uam-spin" />
          <span>Verifying access…</span>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return <LoginPage />;
  }

  if (!authorized) {
    return <AccessDeniedView reason={denialReason || 'ACCOUNT_NOT_PROVISIONED'} />;
  }

  const pageId = routeToPageId(pathname);
  let blockedReason: 'ADMIN_REQUIRED' | 'PAGE_PERMISSION_DENIED' | null = null;
  if (pageId === 'admin' && !isPrimaryAdmin) {
    blockedReason = 'ADMIN_REQUIRED';
  } else if (pageId && pageId !== 'admin' && !canAccessPage(pageId)) {
    blockedReason = 'PAGE_PERMISSION_DENIED';
  }

  return (
    <div className="app-layout">
      <Sidebar />
      <div className="main-content">
        <Topbar />
        {blockedReason ? (
          <AccessDeniedView
            reason={blockedReason}
            showPageBackOnly
            onGoHome={() => router.push('/')}
          />
        ) : (
          children
        )}
      </div>
    </div>
  );
}
