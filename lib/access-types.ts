export type AppPageId =
  | 'home'
  | 'analytics'
  | 'technical'
  | 'fundamental'
  | 'models-investment'
  | 'models-trading'
  | 'risk'
  | 'portfolio'
  | 'career'
  | 'alerts'
  | 'assets'
  | 'settings';

export type AccountStatus = 'Active' | 'Inactive' | 'Suspended';

export type SupportedAction =
  | 'screener.run'
  | 'models.run'
  | 'portfolio.write'
  | 'alerts.write'
  | 'career.trade'
  | 'risk.assess'
  | 'settings.appearance';

export interface AccessPolicy {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  permittedWeekdays: number[]; // 0 (Sun) .. 6 (Sat)
  dailyStartTime: string; // HH:mm (24h)
  dailyEndTime: string; // HH:mm (24h)
  timeZone: string; // IANA timezone, default Asia/Tehran
}

export interface RolePermissions {
  pages: AppPageId[];
  actions: SupportedAction[];
}

export interface RoleRecord {
  roleId: string;
  name: string;
  description: string;
  permissions: RolePermissions;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export interface UserAccountRecord {
  uid: string;
  email: string;
  displayName: string;
  status: AccountStatus;
  roles: string[];
  accessPolicy: AccessPolicy;
  inviteId?: string;
  createdAt?: string | null;
  updatedAt?: string | null;
  lastLoginAt?: string | null;
}

export interface UserInviteRecord {
  inviteId: string;
  email: string;
  displayName: string;
  status: AccountStatus;
  roles: string[];
  accessPolicy: AccessPolicy;
  claimed: boolean;
  createdAt?: string | null;
  updatedAt?: string | null;
}

export type ActivityEventType =
  | 'LOGIN_SUCCESS'
  | 'LOGIN_FAILED'
  | 'LOGOUT'
  | 'SESSION_EXPIRED'
  | 'ACCESS_DENIED'
  | 'ACCOUNT_CREATED'
  | 'ACCOUNT_UPDATED'
  | 'ACCOUNT_STATUS_CHANGED'
  | 'ROLE_CREATED'
  | 'ROLE_UPDATED'
  | 'ROLE_DELETED'
  | 'ROLE_ASSIGNED'
  | 'ACCESS_POLICY_CHANGED';

export type ActivityResult = 'SUCCESS' | 'DENIED' | 'FAILURE';

export interface ActivityLogRecord {
  logId: string;
  userId: string;
  userEmail?: string;
  eventType: ActivityEventType;
  result: ActivityResult;
  description: string;
  metadata?: Record<string, string | number | boolean>;
  timestamp?: string | null;
}

export type AdminAuditAction =
  | 'CREATE_USER'
  | 'UPDATE_USER'
  | 'ACTIVATE_USER'
  | 'DEACTIVATE_USER'
  | 'SUSPEND_USER'
  | 'CREATE_ROLE'
  | 'UPDATE_ROLE'
  | 'DELETE_ROLE'
  | 'ASSIGN_ROLES'
  | 'UPDATE_ACCESS_POLICY'
  | 'CREATE_INVITE'
  | 'DELETE_INVITE';

export type AdminAuditTargetType = 'USER' | 'ROLE' | 'INVITE' | 'ACCESS_POLICY';

export interface AdminAuditLogRecord {
  logId: string;
  adminUserId: string;
  adminEmail: string;
  action: AdminAuditAction;
  targetType: AdminAuditTargetType;
  targetId: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
  timestamp?: string | null;
}

export interface EffectivePermissions {
  isAdmin: boolean;
  pages: AppPageId[];
  actions: SupportedAction[];
}

export type AuthorizationDenialReason =
  | 'OK'
  | 'UNAUTHENTICATED'
  | 'EMAIL_NOT_VERIFIED'
  | 'ACCOUNT_NOT_PROVISIONED'
  | 'ACCOUNT_INACTIVE'
  | 'ACCOUNT_SUSPENDED'
  | 'INVALID_ACCESS_POLICY'
  | 'BEFORE_START_DATE'
  | 'AFTER_END_DATE'
  | 'WEEKDAY_NOT_PERMITTED'
  | 'OUTSIDE_PERMITTED_HOURS'
  | 'ADMIN_REQUIRED'
  | 'PAGE_PERMISSION_DENIED'
  | 'ACTION_PERMISSION_DENIED';

export interface AuthorizationDecision {
  allowed: boolean;
  status: 200 | 401 | 403;
  reason: AuthorizationDenialReason;
  effectivePermissions: EffectivePermissions;
}
