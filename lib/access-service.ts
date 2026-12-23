'use client';

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  Timestamp,
} from 'firebase/firestore';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import {
  auth,
  db,
  getSecondaryAuth,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  ALL_PAGE_IDS,
  SUPPORTED_ACTIONS,
  emailToInviteId,
  generateLogId,
  normalizeEmail,
  slugifyRoleId,
  validateAccessPolicy,
} from './access-policy';
import type {
  AccessPolicy,
  AccountStatus,
  ActivityEventType,
  ActivityLogRecord,
  ActivityResult,
  AdminAuditAction,
  AdminAuditLogRecord,
  AdminAuditTargetType,
  AppPageId,
  RoleRecord,
  SupportedAction,
  UserAccountRecord,
  UserInviteRecord,
} from './access-types';

function toIso(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string') return value;
  return null;
}

function mapUserDoc(id: string, d: Record<string, any>): UserAccountRecord {
  return {
    uid: String(d.uid || id),
    email: String(d.email || ''),
    displayName: String(d.displayName || ''),
    status: d.status as AccountStatus,
    roles: Array.isArray(d.roles) ? d.roles.filter((r: any) => typeof r === 'string') : [],
    accessPolicy: d.accessPolicy as AccessPolicy,
    inviteId: typeof d.inviteId === 'string' ? d.inviteId : undefined,
    createdAt: toIso(d.createdAt),
    updatedAt: toIso(d.updatedAt),
    lastLoginAt: toIso(d.lastLoginAt),
  };
}

function mapInviteDoc(id: string, d: Record<string, any>): UserInviteRecord {
  return {
    inviteId: String(d.inviteId || id),
    email: String(d.email || ''),
    displayName: String(d.displayName || ''),
    status: d.status as AccountStatus,
    roles: Array.isArray(d.roles) ? d.roles.filter((r: any) => typeof r === 'string') : [],
    accessPolicy: d.accessPolicy as AccessPolicy,
    claimed: Boolean(d.claimed),
    createdAt: toIso(d.createdAt),
    updatedAt: toIso(d.updatedAt),
  };
}

function mapRoleDoc(id: string, d: Record<string, any>): RoleRecord {
  return {
    roleId: String(d.roleId || id),
    name: String(d.name || ''),
    description: String(d.description || ''),
    permissions: {
      pages: Array.isArray(d.permissions?.pages) ? d.permissions.pages : [],
      actions: Array.isArray(d.permissions?.actions) ? d.permissions.actions : [],
    },
    createdAt: toIso(d.createdAt),
    updatedAt: toIso(d.updatedAt),
  };
}

export async function recordActivityLog(entry: {
  userId: string;
  userEmail?: string;
  eventType: ActivityEventType;
  result: ActivityResult;
  description: string;
  metadata?: Record<string, string | number | boolean>;
}): Promise<void> {
  if (!auth.currentUser || !auth.currentUser.emailVerified) return;
  const logId = generateLogId('act');
  const path = `activity_logs/${logId}`;
  const payload: Record<string, any> = {
    logId,
    userId: entry.userId,
    eventType: entry.eventType,
    result: entry.result,
    description: entry.description.slice(0, 400),
    timestamp: serverTimestamp(),
  };
  if (entry.userEmail) payload.userEmail = entry.userEmail.slice(0, 254);
  if (entry.metadata && Object.keys(entry.metadata).length > 0) {
    payload.metadata = entry.metadata;
  }
  try {
    await setDoc(doc(db, 'activity_logs', logId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function recordAdminAuditLog(entry: {
  action: AdminAuditAction;
  targetType: AdminAuditTargetType;
  targetId: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
}): Promise<void> {
  const admin = auth.currentUser;
  if (!admin || !admin.email) return;
  const logId = generateLogId('aud');
  const path = `admin_audit_logs/${logId}`;
  const payload: Record<string, any> = {
    logId,
    adminUserId: admin.uid,
    adminEmail: admin.email.slice(0, 254),
    action: entry.action,
    targetType: entry.targetType,
    targetId: entry.targetId.slice(0, 128),
    timestamp: serverTimestamp(),
  };
  if (entry.before !== undefined) payload.before = entry.before;
  if (entry.after !== undefined) payload.after = entry.after;
  try {
    await setDoc(doc(db, 'admin_audit_logs', logId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function tryClaimInviteForCurrentUser(): Promise<UserAccountRecord | null> {
  const user = auth.currentUser;
  if (!user || !user.email || !user.emailVerified) return null;
  const inviteId = await emailToInviteId(user.email);
  const inviteRef = doc(db, 'invites', inviteId);
  let inviteSnap;
  try {
    inviteSnap = await getDoc(inviteRef);
  } catch {
    return null;
  }
  if (!inviteSnap.exists()) return null;
  const invite = mapInviteDoc(inviteSnap.id, inviteSnap.data());
  if (invite.claimed || normalizeEmail(invite.email) !== normalizeEmail(user.email)) return null;

  const userRef = doc(db, 'users', user.uid);
  try {
    const batch = writeBatch(db);
    batch.set(userRef, {
      uid: user.uid,
      email: normalizeEmail(user.email),
      displayName: invite.displayName,
      status: invite.status,
      roles: invite.roles,
      accessPolicy: invite.accessPolicy,
      inviteId: invite.inviteId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      lastLoginAt: serverTimestamp(),
    });
    batch.update(inviteRef, {
      claimed: true,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
  const createdSnap = await getDoc(userRef);
  return createdSnap.exists() ? mapUserDoc(createdSnap.id, createdSnap.data()) : null;
}

export async function updateOwnLastLogin(uid: string): Promise<void> {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return;
    await updateDoc(doc(db, 'users', uid), {
      lastLoginAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Could not update lastLoginAt:', error instanceof Error ? error.message : error);
  }
}

export async function listUsers(): Promise<UserAccountRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(100)));
    return snap.docs.map((d) => mapUserDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function listInvites(): Promise<UserInviteRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'invites'), limit(100)));
    return snap.docs.map((d) => mapInviteDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'invites');
  }
}

export async function listRoles(): Promise<RoleRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'roles'), limit(50)));
    return snap.docs.map((d) => mapRoleDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'roles');
  }
}

export async function listActivityLogs(maxRows = 100): Promise<ActivityLogRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'activity_logs'), orderBy('timestamp', 'desc'), limit(maxRows))
    );
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        logId: String(d.id),
        userId: String(data.userId || ''),
        userEmail: data.userEmail || '',
        eventType: data.eventType as ActivityEventType,
        result: data.result as ActivityResult,
        description: String(data.description || ''),
        metadata: data.metadata,
        timestamp: toIso(data.timestamp),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'activity_logs');
  }
}

export async function listAdminAuditLogs(maxRows = 100): Promise<AdminAuditLogRecord[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'admin_audit_logs'), orderBy('timestamp', 'desc'), limit(maxRows))
    );
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        logId: String(d.id),
        adminUserId: String(data.adminUserId || ''),
        adminEmail: String(data.adminEmail || ''),
        action: data.action as AdminAuditAction,
        targetType: data.targetType as AdminAuditTargetType,
        targetId: String(data.targetId || ''),
        before: data.before || null,
        after: data.after || null,
        timestamp: toIso(data.timestamp),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admin_audit_logs');
  }
}

export async function createOrInviteUser(input: {
  mode: 'email-password' | 'invite';
  email: string;
  displayName: string;
  tempPassword?: string;
  status: AccountStatus;
  roles: string[];
  accessPolicy: AccessPolicy;
}): Promise<{ kind: 'user' | 'invite'; id: string; verificationSent?: boolean; verificationError?: string }> {
  const cleanEmail = normalizeEmail(input.email);
  const cleanName = input.displayName.trim().slice(0, 120);
  if (!cleanEmail || !cleanName) throw new Error('Email and display name are required.');
  if (!validateAccessPolicy(input.accessPolicy)) throw new Error('Invalid access schedule policy.');
  const cleanRoles = Array.from(new Set(input.roles)).slice(0, 20);

  if (input.mode === 'email-password') {
    if (!input.tempPassword || input.tempPassword.length < 8) {
      throw new Error('Temporary password must be at least 8 characters.');
    }
    const secondaryAuth = getSecondaryAuth();
    let createdUid = '';
    let verificationSent = false;
    let verificationError: string | undefined;
    try {
      const cred = await createUserWithEmailAndPassword(secondaryAuth, cleanEmail, input.tempPassword);
      createdUid = cred.user.uid;
      await updateProfile(cred.user, { displayName: cleanName });
      try {
        await sendEmailVerification(cred.user);
        verificationSent = true;
      } catch (verErr: any) {
        verificationError = verErr?.code || verErr?.message || 'Failed to send verification email.';
      }
    } finally {
      await firebaseSignOut(secondaryAuth).catch(() => {});
    }
    const userPayload = {
      uid: createdUid,
      email: cleanEmail,
      displayName: cleanName,
      status: input.status,
      roles: cleanRoles,
      accessPolicy: input.accessPolicy,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'users', createdUid), userPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${createdUid}`);
    }
    await recordAdminAuditLog({
      action: 'CREATE_USER',
      targetType: 'USER',
      targetId: createdUid,
      before: null,
      after: {
        email: cleanEmail,
        displayName: cleanName,
        status: input.status,
        roles: cleanRoles,
        startDate: input.accessPolicy.startDate,
        endDate: input.accessPolicy.endDate,
        verificationSent,
      },
    });
    await recordActivityLog({
      userId: auth.currentUser!.uid,
      userEmail: auth.currentUser!.email || '',
      eventType: 'ACCOUNT_CREATED',
      result: 'SUCCESS',
      description: `Created email/password user ${cleanEmail} (${input.status}, verificationSent=${verificationSent}).`,
      metadata: { targetUid: createdUid, verificationSent },
    });
    return { kind: 'user', id: createdUid, verificationSent, verificationError };
  }

  const inviteId = await emailToInviteId(cleanEmail);
  const invitePayload = {
    inviteId,
    email: cleanEmail,
    displayName: cleanName,
    status: input.status,
    roles: cleanRoles,
    accessPolicy: input.accessPolicy,
    claimed: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'invites', inviteId), invitePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `invites/${inviteId}`);
  }
  await recordAdminAuditLog({
    action: 'CREATE_INVITE',
    targetType: 'INVITE',
    targetId: inviteId,
    before: null,
    after: {
      email: cleanEmail,
      displayName: cleanName,
      status: input.status,
      roles: cleanRoles,
      startDate: input.accessPolicy.startDate,
      endDate: input.accessPolicy.endDate,
    },
  });
  await recordActivityLog({
    userId: auth.currentUser!.uid,
    userEmail: auth.currentUser!.email || '',
    eventType: 'ACCOUNT_CREATED',
    result: 'SUCCESS',
    description: `Pre-authorized invite created for ${cleanEmail}.`,
    metadata: { inviteId },
  });
  return { kind: 'invite', id: inviteId };
}

export async function updateUserBasicInfo(
  existing: UserAccountRecord,
  updates: { displayName: string; email?: string }
): Promise<void> {
  const cleanName = updates.displayName.trim().slice(0, 120);
  if (!cleanName) throw new Error('Display name is required.');
  const path = `users/${existing.uid}`;
  try {
    await updateDoc(doc(db, 'users', existing.uid), {
      displayName: cleanName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
  await recordAdminAuditLog({
    action: 'UPDATE_USER',
    targetType: 'USER',
    targetId: existing.uid,
    before: { displayName: existing.displayName },
    after: { displayName: cleanName },
  });
  await recordActivityLog({
    userId: auth.currentUser!.uid,
    userEmail: auth.currentUser!.email || '',
    eventType: 'ACCOUNT_UPDATED',
    result: 'SUCCESS',
    description: `Updated display name for ${existing.email}.`,
    metadata: { targetUid: existing.uid },
  });
}

export async function setUserStatus(
  existing: UserAccountRecord,
  nextStatus: AccountStatus
): Promise<void> {
  const path = `users/${existing.uid}`;
  try {
    await updateDoc(doc(db, 'users', existing.uid), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
  const action: AdminAuditAction =
    nextStatus === 'Active'
      ? 'ACTIVATE_USER'
      : nextStatus === 'Suspended'
      ? 'SUSPEND_USER'
      : 'DEACTIVATE_USER';
  await recordAdminAuditLog({
    action,
    targetType: 'USER',
    targetId: existing.uid,
    before: { status: existing.status },
    after: { status: nextStatus },
  });
  await recordActivityLog({
    userId: auth.currentUser!.uid,
    userEmail: auth.currentUser!.email || '',
    eventType: 'ACCOUNT_STATUS_CHANGED',
    result: 'SUCCESS',
    description: `Changed account status for ${existing.email}: ${existing.status} -> ${nextStatus}.`,
    metadata: { targetUid: existing.uid, status: nextStatus },
  });
}

export async function setUserRoles(
  existing: UserAccountRecord,
  roleIds: string[]
): Promise<void> {
  const cleanRoles = Array.from(new Set(roleIds)).slice(0, 20);
  const path = `users/${existing.uid}`;
  try {
    await updateDoc(doc(db, 'users', existing.uid), {
      roles: cleanRoles,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
  await recordAdminAuditLog({
    action: 'ASSIGN_ROLES',
    targetType: 'USER',
    targetId: existing.uid,
    before: { roles: existing.roles },
    after: { roles: cleanRoles },
  });
  await recordActivityLog({
    userId: auth.currentUser!.uid,
    userEmail: auth.currentUser!.email || '',
    eventType: 'ROLE_ASSIGNED',
    result: 'SUCCESS',
    description: `Updated roles for ${existing.email}.`,
    metadata: { targetUid: existing.uid },
  });
}

export async function updateUserAccessPolicy(
  existing: UserAccountRecord,
  policy: AccessPolicy
): Promise<void> {
  if (!validateAccessPolicy(policy)) throw new Error('Invalid access schedule policy.');
  const path = `users/${existing.uid}`;
  try {
    await updateDoc(doc(db, 'users', existing.uid), {
      accessPolicy: policy,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
  await recordAdminAuditLog({
    action: 'UPDATE_ACCESS_POLICY',
    targetType: 'ACCESS_POLICY',
    targetId: existing.uid,
    before: { ...existing.accessPolicy },
    after: { ...policy },
  });
  await recordActivityLog({
    userId: auth.currentUser!.uid,
    userEmail: auth.currentUser!.email || '',
    eventType: 'ACCESS_POLICY_CHANGED',
    result: 'SUCCESS',
    description: `Updated access schedule for ${existing.email} (${policy.startDate} to ${policy.endDate}, ${policy.timeZone}).`,
    metadata: { targetUid: existing.uid },
  });
}

export async function deleteInvite(invite: UserInviteRecord): Promise<void> {
  try {
    await deleteDoc(doc(db, 'invites', invite.inviteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `invites/${invite.inviteId}`);
  }
  await recordAdminAuditLog({
    action: 'DELETE_INVITE',
    targetType: 'INVITE',
    targetId: invite.inviteId,
    before: { email: invite.email, displayName: invite.displayName },
    after: null,
  });
}

export async function saveRole(input: {
  roleId?: string;
  name: string;
  description: string;
  pages: AppPageId[];
  actions: SupportedAction[];
  existing?: RoleRecord | null;
}): Promise<string> {
  const cleanName = input.name.trim().slice(0, 80);
  if (!cleanName) throw new Error('Role name is required.');
  const cleanDesc = input.description.trim().slice(0, 300);
  const validPages = Array.from(new Set(input.pages)).filter((p) => ALL_PAGE_IDS.includes(p));
  const validActions = Array.from(new Set(input.actions)).filter((a) => SUPPORTED_ACTIONS.includes(a));
  const roleId = input.existing?.roleId || input.roleId || slugifyRoleId(cleanName);
  const path = `roles/${roleId}`;

  if (input.existing) {
    try {
      await updateDoc(doc(db, 'roles', roleId), {
        name: cleanName,
        description: cleanDesc,
        permissions: { pages: validPages, actions: validActions },
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
    await recordAdminAuditLog({
      action: 'UPDATE_ROLE',
      targetType: 'ROLE',
      targetId: roleId,
      before: {
        name: input.existing.name,
        description: input.existing.description,
        pagesCount: input.existing.permissions.pages.length,
        actionsCount: input.existing.permissions.actions.length,
      },
      after: {
        name: cleanName,
        description: cleanDesc,
        pagesCount: validPages.length,
        actionsCount: validActions.length,
      },
    });
    await recordActivityLog({
      userId: auth.currentUser!.uid,
      userEmail: auth.currentUser!.email || '',
      eventType: 'ROLE_UPDATED',
      result: 'SUCCESS',
      description: `Updated role ${cleanName} (${roleId}).`,
      metadata: { roleId },
    });
  } else {
    try {
      await setDoc(doc(db, 'roles', roleId), {
        roleId,
        name: cleanName,
        description: cleanDesc,
        permissions: { pages: validPages, actions: validActions },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    await recordAdminAuditLog({
      action: 'CREATE_ROLE',
      targetType: 'ROLE',
      targetId: roleId,
      before: null,
      after: {
        name: cleanName,
        description: cleanDesc,
        pagesCount: validPages.length,
        actionsCount: validActions.length,
      },
    });
    await recordActivityLog({
      userId: auth.currentUser!.uid,
      userEmail: auth.currentUser!.email || '',
      eventType: 'ROLE_CREATED',
      result: 'SUCCESS',
      description: `Created role ${cleanName} (${roleId}).`,
      metadata: { roleId },
    });
  }
  return roleId;
}

export async function deleteRoleIfUnassigned(role: RoleRecord): Promise<void> {
  const [usersSnap, invitesSnap] = await Promise.all([
    getDocs(query(collection(db, 'users'), where('roles', 'array-contains', role.roleId), limit(5))),
    getDocs(query(collection(db, 'invites'), where('roles', 'array-contains', role.roleId), limit(5))),
  ]);
  if (!usersSnap.empty || !invitesSnap.empty) {
    throw new Error(
      `Role "${role.name}" cannot be deleted because it is currently assigned to one or more users or invites. Reassign them first.`
    );
  }
  try {
    await deleteDoc(doc(db, 'roles', role.roleId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `roles/${role.roleId}`);
  }
  await recordAdminAuditLog({
    action: 'DELETE_ROLE',
    targetType: 'ROLE',
    targetId: role.roleId,
    before: { name: role.name, roleId: role.roleId },
    after: null,
  });
  await recordActivityLog({
    userId: auth.currentUser!.uid,
    userEmail: auth.currentUser!.email || '',
    eventType: 'ROLE_DELETED',
    result: 'SUCCESS',
    description: `Deleted unassigned role ${role.name} (${role.roleId}).`,
    metadata: { roleId: role.roleId },
  });
}

export async function reportLoginFailureToServer(email: string, errorCode: string): Promise<void> {
  try {
    await fetch('/api/auth/login-failure', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: normalizeEmail(email), errorCode }),
    });
  } catch {
    // Non-blocking best-effort logging
  }
}
