'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { auth } from '@/lib/firebase';
import {
  recordActivityLog,
  reportLoginFailureToServer,
  tryClaimInviteForCurrentUser,
  updateOwnLastLogin,
} from '@/lib/access-service';
import type {
  AppPageId,
  AuthorizationDenialReason,
  EffectivePermissions,
  SupportedAction,
  UserAccountRecord,
} from '@/lib/access-types';

const EMPTY_PERMISSIONS: EffectivePermissions = {
  isAdmin: false,
  pages: [],
  actions: [],
};

interface AuthContextValue {
  authReady: boolean;
  loadingSession: boolean;
  firebaseUser: User | null;
  userRecord: UserAccountRecord | null;
  isPrimaryAdmin: boolean;
  authorized: boolean;
  denialReason: AuthorizationDenialReason | null;
  effectivePermissions: EffectivePermissions;
  serverTimeIso: string | null;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  resendVerification: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  refreshAuthorization: (logLoginSuccess?: boolean) => Promise<void>;
  getIdToken: () => Promise<string | null>;
  canAccessPage: (page: AppPageId) => boolean;
  canPerformAction: (action: SupportedAction) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [loadingSession, setLoadingSession] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userRecord, setUserRecord] = useState<UserAccountRecord | null>(null);
  const [isPrimaryAdmin, setIsPrimaryAdmin] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [denialReason, setDenialReason] = useState<AuthorizationDenialReason | null>(null);
  const [effectivePermissions, setEffectivePermissions] = useState<EffectivePermissions>(EMPTY_PERMISSIONS);
  const [serverTimeIso, setServerTimeIso] = useState<string | null>(null);

  const clearAuthState = useCallback(() => {
    setUserRecord(null);
    setIsPrimaryAdmin(false);
    setAuthorized(false);
    setDenialReason(null);
    setEffectivePermissions(EMPTY_PERMISSIONS);
    setServerTimeIso(null);
  }, []);

  const verifyWithServer = useCallback(
    async (user: User, logLoginSuccess = false, forceRefresh = false) => {
      setLoadingSession(true);
      try {
        const token = await user.getIdToken(forceRefresh);
        let res = await fetch('/api/auth/me', {
          method: 'GET',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          const data = await res.json().catch(() => ({}));
          if (data.reason === 'SESSION_EXPIRED') {
            setDenialReason('UNAUTHENTICATED');
          }
          clearAuthState();
          await firebaseSignOut(auth).catch(() => {});
          return;
        }
        let data = await res.json();

        // If verified non-admin user has no profile yet, try claiming an admin-created invite atomically
        if (!data.authorized && data.reason === 'ACCOUNT_NOT_PROVISIONED' && user.emailVerified) {
          const claimed = await tryClaimInviteForCurrentUser().catch(() => null);
          if (claimed) {
            const freshToken = await user.getIdToken(true);
            res = await fetch('/api/auth/me', {
              method: 'GET',
              headers: { Authorization: `Bearer ${freshToken}` },
            });
            data = await res.json();
          }
        }

        setServerTimeIso(data.serverTimeIso || null);
        setIsPrimaryAdmin(Boolean(data.isPrimaryAdmin));
        setUserRecord(data.user || null);
        setEffectivePermissions(data.effectivePermissions || EMPTY_PERMISSIONS);
        setAuthorized(Boolean(data.authorized));
        setDenialReason(
          data.authorized ? null : (data.reason as AuthorizationDenialReason) || 'ACCOUNT_NOT_PROVISIONED'
        );

        const tokenEmailVerified = data.emailVerified === true;
        if (data.authorized) {
          if (data.user?.uid && !data.isPrimaryAdmin) {
            void updateOwnLastLogin(data.user.uid);
          }
          if (logLoginSuccess && tokenEmailVerified) {
            void recordActivityLog({
              userId: user.uid,
              userEmail: user.email || '',
              eventType: 'LOGIN_SUCCESS',
              result: 'SUCCESS',
              description: data.isPrimaryAdmin
                ? 'Primary Admin signed in.'
                : 'Authorized user signed in.',
            }).catch(() => {});
          }
        } else if (tokenEmailVerified && data.reason !== 'EMAIL_NOT_VERIFIED') {
          void recordActivityLog({
            userId: user.uid,
            userEmail: user.email || '',
            eventType: 'ACCESS_DENIED',
            result: 'DENIED',
            description: `Sign-in blocked (${data.reason || 'UNAUTHORIZED'}).`,
            metadata: { reason: String(data.reason || 'UNAUTHORIZED') },
          }).catch(() => {});
        }
      } catch {
        setAuthorized(false);
        setEffectivePermissions(EMPTY_PERMISSIONS);
        setDenialReason('INVALID_ACCESS_POLICY');
      } finally {
        setLoadingSession(false);
      }
    },
    [clearAuthState]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await verifyWithServer(user, false);
      } else {
        clearAuthState();
      }
      setAuthReady(true);
    });
    return unsub;
  }, [verifyWithServer, clearAuthState]);

  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      try {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        await verifyWithServer(cred.user, true);
      } catch (err: any) {
        void reportLoginFailureToServer(email, err?.code || 'auth/invalid-credential');
        throw err;
      }
    },
    [verifyWithServer]
  );

  const loginWithGoogle = useCallback(async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    try {
      const cred = await signInWithPopup(auth, provider);
      await verifyWithServer(cred.user, true);
    } catch (err: any) {
      if (err?.code !== 'auth/popup-closed-by-user') {
        void reportLoginFailureToServer('google-oauth', err?.code || 'auth/popup-error');
      }
      throw err;
    }
  }, [verifyWithServer]);

  const logout = useCallback(async () => {
    const current = auth.currentUser;
    if (current && current.emailVerified) {
      await recordActivityLog({
        userId: current.uid,
        userEmail: current.email || '',
        eventType: 'LOGOUT',
        result: 'SUCCESS',
        description: 'User signed out.',
      }).catch(() => {});
    }
    await firebaseSignOut(auth);
    clearAuthState();
  }, [clearAuthState]);

  const resendVerification = useCallback(async () => {
    if (auth.currentUser && !auth.currentUser.emailVerified) {
      await sendEmailVerification(auth.currentUser);
    }
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    const trimmed = email.trim();
    if (!trimmed) throw new Error('Email is required.');
    await sendPasswordResetEmail(auth, trimmed);
  }, []);

  const refreshAuthorization = useCallback(
    async (logLoginSuccess = false) => {
      if (auth.currentUser) {
        await auth.currentUser.reload().catch(() => {});
        await verifyWithServer(auth.currentUser, logLoginSuccess, true);
      }
    },
    [verifyWithServer]
  );

  const getIdToken = useCallback(async (): Promise<string | null> => {
    if (!auth.currentUser) return null;
    try {
      return await auth.currentUser.getIdToken();
    } catch {
      return null;
    }
  }, []);

  const canAccessPage = useCallback(
    (page: AppPageId): boolean => {
      if (!authorized) return false;
      if (isPrimaryAdmin) return true;
      return effectivePermissions.pages.includes(page);
    },
    [authorized, isPrimaryAdmin, effectivePermissions.pages]
  );

  const canPerformAction = useCallback(
    (action: SupportedAction): boolean => {
      if (!authorized) return false;
      if (isPrimaryAdmin) return true;
      return effectivePermissions.actions.includes(action);
    },
    [authorized, isPrimaryAdmin, effectivePermissions.actions]
  );

  return (
    <AuthContext.Provider
      value={{
        authReady,
        loadingSession,
        firebaseUser,
        userRecord,
        isPrimaryAdmin,
        authorized,
        denialReason,
        effectivePermissions,
        serverTimeIso,
        loginWithEmail,
        loginWithGoogle,
        logout,
        resendVerification,
        sendPasswordReset,
        refreshAuthorization,
        getIdToken,
        canAccessPage,
        canPerformAction,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
