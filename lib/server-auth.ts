import { NextResponse } from 'next/server';
import { getApps, getApp, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import firebaseConfig from '../firebase-applet-config.json';
import {
  authorizeAccess,
  generateLogId,
  isPrimaryAdminEmail,
  isValidSafeId,
} from './access-policy';
import type {
  AccessPolicy,
  AppPageId,
  AuthorizationDecision,
  RoleRecord,
  SupportedAction,
  UserAccountRecord,
} from './access-types';

// Initialize Firebase Admin ONLY with projectId for IAM-free cryptographic verifyIdToken()
const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);

const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
  firebaseConfig.projectId
)}/databases/${encodeURIComponent(firebaseConfig.firestoreDatabaseId)}/documents`;

export interface AuthenticatedContext {
  uid: string;
  /** Stable numeric ID for compatibility with existing BazaarPulse user-scoped records. */
  numericId: number;
  email: string;
  displayName: string;
  emailVerified: boolean;
  idToken: string;
  isPrimaryAdmin: boolean;
  userRecord: UserAccountRecord | null;
  roles: RoleRecord[];
  decision: AuthorizationDecision;
  serverTimeIso: string;
}

const g = globalThis as unknown as { __bpUidNumMap?: Map<string, number>; __bpNextNumId?: number };
function resolveNumericUserId(uid: string, isPrimaryAdmin: boolean): number {
  if (isPrimaryAdmin) return 1;
  if (!g.__bpUidNumMap) {
    g.__bpUidNumMap = new Map();
    g.__bpNextNumId = 100;
  }
  const existing = g.__bpUidNumMap.get(uid);
  if (existing) return existing;
  const next = g.__bpNextNumId || 100;
  g.__bpNextNumId = next + 1;
  g.__bpUidNumMap.set(uid, next);
  return next;
}

function decodeFirestoreValue(value: any): any {
  if (!value || typeof value !== 'object') return undefined;
  if ('nullValue' in value) return null;
  if ('booleanValue' in value) return Boolean(value.booleanValue);
  if ('integerValue' in value) return Number(value.integerValue);
  if ('doubleValue' in value) return Number(value.doubleValue);
  if ('stringValue' in value) return String(value.stringValue);
  if ('timestampValue' in value) return String(value.timestampValue);
  if ('arrayValue' in value) {
    const arr = value.arrayValue?.values;
    return Array.isArray(arr) ? arr.map(decodeFirestoreValue) : [];
  }
  if ('mapValue' in value) {
    const fields = value.mapValue?.fields || {};
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(fields)) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return undefined;
}

function decodeFirestoreDoc(docJson: any): Record<string, any> {
  const fields = docJson?.fields || {};
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = decodeFirestoreValue(v);
  }
  return out;
}

async function fetchFirestoreDocAsUser(
  docPath: string,
  idToken: string
): Promise<{ status: number; data: Record<string, any> | null }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(`${FIRESTORE_BASE}/${docPath}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${idToken}` },
      signal: controller.signal,
    });
    if (res.status === 404 || res.status === 403 || !res.ok) {
      return { status: res.status, data: null };
    }
    const json = await res.json();
    return { status: 200, data: decodeFirestoreDoc(json) };
  } finally {
    clearTimeout(timeout);
  }
}

export async function logActivityAsUser(
  idToken: string,
  entry: {
    userId: string;
    userEmail?: string;
    eventType: string;
    result: 'SUCCESS' | 'DENIED' | 'FAILURE';
    description: string;
    metadata?: Record<string, string | number | boolean>;
  }
): Promise<boolean> {
  const logId = generateLogId('srv');
  const docName = `projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents/activity_logs/${logId}`;
  const safeMetaFields: Record<string, any> = {};
  if (entry.metadata) {
    for (const [k, v] of Object.entries(entry.metadata).slice(0, 10)) {
      if (typeof v === 'string') safeMetaFields[k] = { stringValue: v.slice(0, 120) };
      else if (typeof v === 'number') safeMetaFields[k] = { doubleValue: v };
      else if (typeof v === 'boolean') safeMetaFields[k] = { booleanValue: v };
    }
  }
  const fields: Record<string, any> = {
    logId: { stringValue: logId },
    userId: { stringValue: entry.userId },
    userEmail: { stringValue: (entry.userEmail || '').slice(0, 254) },
    eventType: { stringValue: entry.eventType },
    result: { stringValue: entry.result },
    description: { stringValue: entry.description.slice(0, 400) },
  };
  if (Object.keys(safeMetaFields).length > 0) {
    fields.metadata = { mapValue: { fields: safeMetaFields } };
  }
  const commitUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    firebaseConfig.projectId
  )}/databases/${encodeURIComponent(firebaseConfig.firestoreDatabaseId)}/documents:commit`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(commitUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        writes: [
          {
            update: { name: docName, fields },
            updateTransforms: [{ fieldPath: 'timestamp', setToServerValue: 'REQUEST_TIME' }],
            currentDocument: { exists: false },
          },
        ],
      }),
      signal: controller.signal,
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timeout);
  }
}

export async function verifyAndLoadCaller(req: Request): Promise<
  | { ok: true; ctx: AuthenticatedContext }
  | { ok: false; status: 401 | 403 | 503; reason: string; message: string }
> {
  const authHeader = req.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, reason: 'UNAUTHENTICATED', message: 'Authentication required.' };
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    return { ok: false, status: 401, reason: 'UNAUTHENTICATED', message: 'Authentication required.' };
  }

  let decoded: any;
  try {
    decoded = await adminAuth.verifyIdToken(idToken);
  } catch (err: any) {
    const code = err?.code || '';
    const isExpired = code === 'auth/id-token-expired';
    return {
      ok: false,
      status: 401,
      reason: isExpired ? 'SESSION_EXPIRED' : 'UNAUTHENTICATED',
      message: isExpired ? 'Session expired. Please sign in again.' : 'Invalid authentication token.',
    };
  }

  const uid = String(decoded?.uid || '');
  const email = typeof decoded?.email === 'string' ? decoded.email : '';
  const emailVerified = decoded?.email_verified === true;
  if (!uid || !isValidSafeId(uid)) {
    return { ok: false, status: 401, reason: 'UNAUTHENTICATED', message: 'Invalid authenticated identity.' };
  }

  const configuredAdminEmail = process.env.PRIMARY_ADMIN_EMAIL || undefined;
  const isPrimaryByEmail = emailVerified && isPrimaryAdminEmail(email, configuredAdminEmail);
  let isPrimaryAdmin = isPrimaryByEmail;
  let userRecord: UserAccountRecord | null = null;
  let roles: RoleRecord[] = [];

  if (emailVerified) {
    try {
      const [adminDocRes, userDocRes] = await Promise.all([
        isPrimaryByEmail
          ? Promise.resolve({ status: 200, data: null })
          : fetchFirestoreDocAsUser(`admins/${encodeURIComponent(uid)}`, idToken),
        fetchFirestoreDocAsUser(`users/${encodeURIComponent(uid)}`, idToken),
      ]);
      if (!isPrimaryByEmail && adminDocRes.status === 200) {
        isPrimaryAdmin = true;
      }
      if (userDocRes.status === 200 && userDocRes.data) {
        const d = userDocRes.data;
        userRecord = {
          uid: String(d.uid || uid),
          email: String(d.email || email),
          displayName: String(d.displayName || email),
          status: d.status,
          roles: Array.isArray(d.roles) ? d.roles.filter((r: any) => typeof r === 'string') : [],
          accessPolicy: d.accessPolicy as AccessPolicy,
          inviteId: typeof d.inviteId === 'string' ? d.inviteId : undefined,
          createdAt: d.createdAt || null,
          updatedAt: d.updatedAt || null,
          lastLoginAt: d.lastLoginAt || null,
        };
      } else if (userDocRes.status >= 500) {
        return {
          ok: false,
          status: 503,
          reason: 'DATABASE_UNAVAILABLE',
          message: 'Authorization store unavailable. Access denied.',
        };
      }

      if (!isPrimaryAdmin && userRecord && userRecord.roles.length > 0) {
        const uniqueRoleIds = Array.from(new Set(userRecord.roles)).filter(isValidSafeId).slice(0, 20);
        const roleResponses = await Promise.all(
          uniqueRoleIds.map((rid) => fetchFirestoreDocAsUser(`roles/${encodeURIComponent(rid)}`, idToken))
        );
        for (const rRes of roleResponses) {
          if (rRes.status >= 500) {
            return {
              ok: false,
              status: 503,
              reason: 'DATABASE_UNAVAILABLE',
              message: 'Authorization store unavailable. Access denied.',
            };
          }
          if (rRes.status === 200 && rRes.data) {
            const rd = rRes.data;
            roles.push({
              roleId: String(rd.roleId || ''),
              name: String(rd.name || ''),
              description: String(rd.description || ''),
              permissions: {
                pages: Array.isArray(rd.permissions?.pages) ? rd.permissions.pages : [],
                actions: Array.isArray(rd.permissions?.actions) ? rd.permissions.actions : [],
              },
              createdAt: rd.createdAt || null,
              updatedAt: rd.updatedAt || null,
            });
          }
        }
      }
    } catch {
      return {
        ok: false,
        status: 503,
        reason: 'DATABASE_UNAVAILABLE',
        message: 'Authorization verification unavailable. Access denied.',
      };
    }
  }

  const nowMs = Date.now();
  const baseDecision = authorizeAccess({
    isAuthenticated: true,
    emailVerified,
    isPrimaryAdmin,
    userRecord,
    roles,
    nowMs,
  });

  return {
    ok: true,
    ctx: {
      uid,
      numericId: resolveNumericUserId(uid, isPrimaryAdmin),
      email,
      displayName: userRecord?.displayName || String(decoded?.name || email.split('@')[0] || 'User'),
      emailVerified,
      idToken,
      isPrimaryAdmin,
      userRecord,
      roles,
      decision: baseDecision,
      serverTimeIso: new Date(nowMs).toISOString(),
    },
  };
}

/**
 * Authorizes an incoming Next.js App Router API request using BASIS_02's
 * Firebase ID Token + Firestore RBAC + Schedule Policy model.
 */
export async function requireAuthorizedRequest(
  req: Request,
  options: {
    requiredPage?: AppPageId;
    requiredAction?: SupportedAction;
    requireAdmin?: boolean;
  } = {}
): Promise<{ ok: true; ctx: AuthenticatedContext } | { ok: false; response: NextResponse }> {
  const result = await verifyAndLoadCaller(req);
  if (!result.ok) {
    return {
      ok: false,
      response: NextResponse.json({ error: result.message, reason: result.reason }, { status: result.status }),
    };
  }
  const { ctx } = result;
  const decision = authorizeAccess({
    isAuthenticated: true,
    emailVerified: ctx.emailVerified,
    isPrimaryAdmin: ctx.isPrimaryAdmin,
    userRecord: ctx.userRecord,
    roles: ctx.roles,
    requiredPage: options.requiredPage,
    requiredAction: options.requiredAction,
    requireAdmin: options.requireAdmin,
    nowMs: Date.now(),
  });
  ctx.decision = decision;

  if (!decision.allowed) {
    if (ctx.emailVerified) {
      const reqPath = new URL(req.url).pathname;
      void logActivityAsUser(ctx.idToken, {
        userId: ctx.uid,
        userEmail: ctx.email,
        eventType: 'ACCESS_DENIED',
        result: 'DENIED',
        description: `Denied ${req.method} ${reqPath} (${decision.reason})`,
        metadata: {
          reason: decision.reason,
          endpoint: reqPath,
          ...(options.requiredPage ? { page: options.requiredPage } : {}),
          ...(options.requiredAction ? { action: options.requiredAction } : {}),
        },
      });
    }
    return {
      ok: false,
      response: NextResponse.json({ error: 'Access denied.', reason: decision.reason }, { status: decision.status }),
    };
  }

  return { ok: true, ctx };
}

const loginFailureBuckets = new Map<string, { count: number; resetAt: number }>();
export function checkLoginFailureRateLimit(ip: string): boolean {
  const now = Date.now();
  const windowMs = 60_000;
  const maxPerMin = 20;
  const existing = loginFailureBuckets.get(ip);
  if (!existing || existing.resetAt < now) {
    if (loginFailureBuckets.size > 5000) loginFailureBuckets.clear();
    loginFailureBuckets.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (existing.count >= maxPerMin) return false;
  existing.count += 1;
  return true;
}
