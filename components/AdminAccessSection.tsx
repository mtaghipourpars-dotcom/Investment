'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Users,
  Shield,
  CalendarClock,
  Activity,
  History,
  Plus,
  Edit3,
  Trash2,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  UserPlus,
  Loader2,
  X,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import { useLang } from '@/lib/i18n';
import {
  ALL_PAGE_IDS,
  ACTION_METADATA,
  PAGE_METADATA,
  SUPPORTED_ACTIONS,
  createDefaultAccessPolicy,
} from '@/lib/access-policy';
import {
  createOrInviteUser,
  deleteInvite,
  deleteRoleIfUnassigned,
  listActivityLogs,
  listAdminAuditLogs,
  listInvites,
  listRoles,
  listUsers,
  saveRole,
  setUserRoles,
  setUserStatus,
  updateUserAccessPolicy,
  updateUserBasicInfo,
} from '@/lib/access-service';
import type {
  AccessPolicy,
  AccountStatus,
  ActivityLogRecord,
  AdminAuditLogRecord,
  AppPageId,
  RoleRecord,
  SupportedAction,
  UserAccountRecord,
  UserInviteRecord,
} from '@/lib/access-types';

type TabKey = 'users' | 'roles' | 'activity' | 'audit';

const WEEKDAYS = [
  { idx: 6, en: 'Sat', fa: 'ش' },
  { idx: 0, en: 'Sun', fa: 'ی' },
  { idx: 1, en: 'Mon', fa: 'د' },
  { idx: 2, en: 'Tue', fa: 'س' },
  { idx: 3, en: 'Wed', fa: 'چ' },
  { idx: 4, en: 'Thu', fa: 'پ' },
  { idx: 5, en: 'Fri', fa: 'ج' },
];

function PolicyEditor({
  value,
  onChange,
  isFa,
}: {
  value: AccessPolicy;
  onChange: (next: AccessPolicy) => void;
  isFa: boolean;
}) {
  const toggleDay = (idx: number) => {
    const exists = value.permittedWeekdays.includes(idx);
    const next = exists
      ? value.permittedWeekdays.filter((d) => d !== idx)
      : [...value.permittedWeekdays, idx];
    if (next.length === 0) return;
    onChange({ ...value, permittedWeekdays: next });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="uam-grid-3">
        <div className="uam-field">
          <label className="uam-label">{isFa ? 'تاریخ شروع' : 'Start Date'}</label>
          <input
            type="date"
            className="uam-input"
            dir="ltr"
            value={value.startDate}
            onChange={(e) => onChange({ ...value, startDate: e.target.value })}
          />
        </div>
        <div className="uam-field">
          <label className="uam-label">{isFa ? 'تاریخ پایان' : 'End Date'}</label>
          <input
            type="date"
            className="uam-input"
            dir="ltr"
            value={value.endDate}
            onChange={(e) => onChange({ ...value, endDate: e.target.value })}
          />
        </div>
        <div className="uam-field">
          <label className="uam-label">{isFa ? 'منطقه زمانی' : 'Time Zone'}</label>
          <input
            type="text"
            className="uam-input"
            dir="ltr"
            value={value.timeZone}
            onChange={(e) => onChange({ ...value, timeZone: e.target.value })}
          />
        </div>
      </div>

      <div className="uam-grid-2">
        <div className="uam-field">
          <label className="uam-label">{isFa ? 'ساعت شروع روزانه' : 'Daily Start Time'}</label>
          <input
            type="time"
            className="uam-input"
            dir="ltr"
            value={value.dailyStartTime}
            onChange={(e) => onChange({ ...value, dailyStartTime: e.target.value })}
          />
        </div>
        <div className="uam-field">
          <label className="uam-label">{isFa ? 'ساعت پایان روزانه' : 'Daily End Time'}</label>
          <input
            type="time"
            className="uam-input"
            dir="ltr"
            value={value.dailyEndTime}
            onChange={(e) => onChange({ ...value, dailyEndTime: e.target.value })}
          />
        </div>
      </div>

      <div className="uam-field">
        <label className="uam-label">{isFa ? 'روزهای مجاز هفته' : 'Permitted Weekdays'}</label>
        <div className="uam-days">
          {WEEKDAYS.map((d) => {
            const active = value.permittedWeekdays.includes(d.idx);
            return (
              <button
                key={d.idx}
                type="button"
                className={'uam-day-btn' + (active ? ' active' : '')}
                onClick={() => toggleDay(d.idx)}
              >
                {isFa ? d.fa : d.en}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default function AdminAccessSection() {
  const { isPrimaryAdmin } = useAuth();
  const { lang } = useLang();
  const isFa = lang === 'fa';

  const [tab, setTab] = useState<TabKey>('users');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [users, setUsers] = useState<UserAccountRecord[]>([]);
  const [invites, setInvites] = useState<UserInviteRecord[]>([]);
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLogRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AdminAuditLogRecord[]>([]);

  // User Create / Invite modal state
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [createMode, setCreateMode] = useState<'invite' | 'email-password'>('invite');
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newStatus, setNewStatus] = useState<AccountStatus>('Active');
  const [newRoles, setNewRoles] = useState<string[]>([]);
  const [newPolicy, setNewPolicy] = useState<AccessPolicy>(() => createDefaultAccessPolicy());

  // Edit user modal state
  const [editingUser, setEditingUser] = useState<UserAccountRecord | null>(null);
  const [editName, setEditName] = useState('');
  const [editRoles, setEditRoles] = useState<string[]>([]);
  const [editPolicy, setEditPolicy] = useState<AccessPolicy>(() => createDefaultAccessPolicy());

  // Role modal state
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleRecord | null>(null);
  const [roleName, setRoleName] = useState('');
  const [roleDesc, setRoleDesc] = useState('');
  const [rolePages, setRolePages] = useState<AppPageId[]>(['home']);
  const [roleActions, setRoleActions] = useState<SupportedAction[]>([]);

  const loadAll = useCallback(async () => {
    if (!isPrimaryAdmin) return;
    setLoading(true);
    try {
      const [u, i, r, act, aud] = await Promise.all([
        listUsers(),
        listInvites(),
        listRoles(),
        listActivityLogs(100),
        listAdminAuditLogs(100),
      ]);
      setUsers(u);
      setInvites(i);
      setRoles(r);
      setActivityLogs(act);
      setAuditLogs(aud);
    } catch (err: any) {
      setFeedback({
        kind: 'err',
        text: err?.message || (isFa ? 'خطا در بارگذاری داده‌ها.' : 'Failed to load access control records.'),
      });
    } finally {
      setLoading(false);
    }
  }, [isPrimaryAdmin, isFa]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  if (!isPrimaryAdmin) {
    return (
      <div className="content">
        <div className="empty-box">
          <div style={{ fontSize: 24, marginBottom: 8 }}>⛔</div>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>
            {isFa ? 'این بخش فقط برای مدیر اصلی در دسترس است.' : 'Primary Admin privileges are required.'}
          </div>
        </div>
      </div>
    );
  }

  const toggleArr = <T,>(arr: T[], val: T): T[] =>
    arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await createOrInviteUser({
        mode: createMode,
        email: newEmail,
        displayName: newName,
        tempPassword: createMode === 'email-password' ? newPassword : undefined,
        status: newStatus,
        roles: newRoles,
        accessPolicy: newPolicy,
      });
      setShowCreateUser(false);
      setNewEmail('');
      setNewName('');
      setNewPassword('');
      setNewRoles([]);
      setNewPolicy(createDefaultAccessPolicy());
      setFeedback({
        kind: 'ok',
        text:
          res.kind === 'invite'
            ? isFa
              ? 'دعوت‌نامه مجازسازی‌شده ثبت شد. کاربر پس از ورود با ایمیل تأییدشده فعال می‌شود.'
              : 'Pre-authorized invite created. User will be provisioned automatically on verified sign-in.'
            : isFa
            ? `کاربر با ایمیل/رمز عبور ایجاد شد (${res.verificationSent ? 'ایمیل تأیید ارسال شد' : 'ایمیل تأیید ارسال نشد'}).`
            : `User created (${res.verificationSent ? 'verification email sent' : 'verification email pending'}).`,
      });
      await loadAll();
    } catch (err: any) {
      setFeedback({ kind: 'err', text: err?.message || 'Failed to provision user.' });
    } finally {
      setBusy(false);
    }
  };

  const openEditUser = (u: UserAccountRecord) => {
    setEditingUser(u);
    setEditName(u.displayName);
    setEditRoles([...u.roles]);
    setEditPolicy({ ...u.accessPolicy, permittedWeekdays: [...u.accessPolicy.permittedWeekdays] });
  };

  const handleSaveEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    setBusy(true);
    setFeedback(null);
    try {
      if (editName.trim() !== editingUser.displayName) {
        await updateUserBasicInfo(editingUser, { displayName: editName });
      }
      await setUserRoles(editingUser, editRoles);
      await updateUserAccessPolicy(editingUser, editPolicy);
      setEditingUser(null);
      setFeedback({
        kind: 'ok',
        text: isFa ? 'تنظیمات کاربر ذخیره شد.' : 'User access settings updated.',
      });
      await loadAll();
    } catch (err: any) {
      setFeedback({ kind: 'err', text: err?.message || 'Update failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleStatusChange = async (u: UserAccountRecord, next: AccountStatus) => {
    setBusy(true);
    setFeedback(null);
    try {
      await setUserStatus(u, next);
      await loadAll();
      setFeedback({
        kind: 'ok',
        text: isFa ? `وضعیت ${u.email} به ${next} تغییر یافت.` : `Status for ${u.email} changed to ${next}.`,
      });
    } catch (err: any) {
      setFeedback({ kind: 'err', text: err?.message || 'Status update failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteInvite = async (inv: UserInviteRecord) => {
    setBusy(true);
    setFeedback(null);
    try {
      await deleteInvite(inv);
      await loadAll();
      setFeedback({ kind: 'ok', text: isFa ? 'دعوت‌نامه حذف شد.' : 'Invite deleted.' });
    } catch (err: any) {
      setFeedback({ kind: 'err', text: err?.message || 'Delete failed.' });
    } finally {
      setBusy(false);
    }
  };

  const openRoleModal = (role: RoleRecord | null) => {
    setEditingRole(role);
    setRoleName(role?.name || '');
    setRoleDesc(role?.description || '');
    setRolePages(role ? [...role.permissions.pages] : ['home']);
    setRoleActions(role ? [...role.permissions.actions] : []);
    setShowRoleModal(true);
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      await saveRole({
        existing: editingRole,
        name: roleName,
        description: roleDesc,
        pages: rolePages,
        actions: roleActions,
      });
      setShowRoleModal(false);
      setFeedback({ kind: 'ok', text: isFa ? 'نقش ذخیره شد.' : 'Role saved.' });
      await loadAll();
    } catch (err: any) {
      setFeedback({ kind: 'err', text: err?.message || 'Role save failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteRole = async (role: RoleRecord) => {
    setBusy(true);
    setFeedback(null);
    try {
      await deleteRoleIfUnassigned(role);
      await loadAll();
      setFeedback({ kind: 'ok', text: isFa ? 'نقش حذف شد.' : 'Role deleted.' });
    } catch (err: any) {
      setFeedback({ kind: 'err', text: err?.message || 'Role delete failed.' });
    } finally {
      setBusy(false);
    }
  };

  const roleNameMap = new Map(roles.map((r) => [r.roleId, r.name]));

  return (
    <div className="content">
      <div className="uam-head" style={{ marginBottom: 16, flexWrap: 'wrap' }}>
        <div>
          <div className="page-title">
            {isFa ? 'مدیریت کاربران، نقش‌ها و دسترسی‌ها (UAM)' : 'User Access Management (UAM)'}
          </div>
          <div className="page-sub">
            {isFa
              ? 'مبتنی بر Firebase Auth و Firestore · سیاست تاریخ/ساعت/روز هفته · ثبت گزارش تغییرات'
              : 'Firebase Auth + Firestore RBAC · Date/Time/Weekday schedule policies · Immutable audit trail'}
          </div>
        </div>
        <div className="uam-row-actions">
          <button type="button" className="uam-btn sm" onClick={() => void loadAll()} disabled={loading}>
            <RefreshCw size={13} className={loading ? 'uam-spin' : ''} />
            <span>{isFa ? 'بروزرسانی' : 'Refresh'}</span>
          </button>
          <button type="button" className="uam-btn primary sm" onClick={() => setShowCreateUser(true)}>
            <UserPlus size={13} />
            <span>{isFa ? 'افزودن / دعوت کاربر' : 'Provision / Invite User'}</span>
          </button>
          <button type="button" className="uam-btn sm" onClick={() => openRoleModal(null)}>
            <Plus size={13} />
            <span>{isFa ? 'نقش جدید' : 'New Role'}</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div className={'uam-alert ' + (feedback.kind === 'ok' ? 'ok' : 'err')} style={{ marginBottom: 14 }}>
          {feedback.kind === 'ok' ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
          <span style={{ flex: 1 }}>{feedback.text}</span>
          <button type="button" className="uam-link" onClick={() => setFeedback(null)}>
            <X size={14} />
          </button>
        </div>
      )}

      <div className="uam-tabs">
        <button type="button" className={'uam-tab' + (tab === 'users' ? ' active' : '')} onClick={() => setTab('users')}>
          <Users size={14} />
          <span>{isFa ? `کاربران و دعوت‌ها (${users.length + invites.filter((i) => !i.claimed).length})` : `Users & Invites (${users.length + invites.filter((i) => !i.claimed).length})`}</span>
        </button>
        <button type="button" className={'uam-tab' + (tab === 'roles' ? ' active' : '')} onClick={() => setTab('roles')}>
          <Shield size={14} />
          <span>{isFa ? `نقش‌ها (${roles.length})` : `Roles (${roles.length})`}</span>
        </button>
        <button type="button" className={'uam-tab' + (tab === 'activity' ? ' active' : '')} onClick={() => setTab('activity')}>
          <Activity size={14} />
          <span>{isFa ? 'لاگ فعالیت‌ها' : 'Activity Logs'}</span>
        </button>
        <button type="button" className={'uam-tab' + (tab === 'audit' ? ' active' : '')} onClick={() => setTab('audit')}>
          <History size={14} />
          <span>{isFa ? 'آدیت تغییرات ادمین' : 'Admin Audit Logs'}</span>
        </button>
      </div>

      {tab === 'users' && (
        <>
          <div className="uam-panel">
            <div style={{ fontWeight: 800, color: '#fff', marginBottom: 10 }}>
              {isFa ? 'کاربران ثبت‌شده در Firestore' : 'Provisioned Users'}
            </div>
            <div className="uam-table-wrap">
              <table className="uam-table">
                <thead>
                  <tr>
                    <th>{isFa ? 'نام / ایمیل' : 'User / Email'}</th>
                    <th>{isFa ? 'وضعیت' : 'Status'}</th>
                    <th>{isFa ? 'نقش‌ها' : 'Roles'}</th>
                    <th>{isFa ? 'زمان‌بندی دسترسی' : 'Schedule Window'}</th>
                    <th>{isFa ? 'عملیات' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody>
                  {users.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ color: 'var(--ts)', textAlign: 'center', padding: 20 }}>
                        {isFa ? 'هنوز کاربری ثبت نشده است.' : 'No provisioned users yet.'}
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => (
                      <tr key={u.uid}>
                        <td>
                          <div style={{ fontWeight: 700, color: '#fff' }}>{u.displayName}</div>
                          <div className="uam-mono" style={{ color: 'var(--ts)' }}>{u.email}</div>
                        </td>
                        <td>
                          <span className={'uam-tag ' + (u.status === 'Active' ? 'ok' : u.status === 'Suspended' ? 'bad' : 'warn')}>
                            {u.status}
                          </span>
                        </td>
                        <td>
                          <div className="uam-row-actions">
                            {u.roles.length === 0 ? (
                              <span style={{ color: 'var(--tm)', fontSize: 11 }}>{isFa ? 'بدون نقش' : 'None'}</span>
                            ) : (
                              u.roles.map((rid) => (
                                <span key={rid} className="uam-tag acc">{roleNameMap.get(rid) || rid}</span>
                              ))
                            )}
                          </div>
                        </td>
                        <td className="uam-mono" style={{ color: 'var(--ts)' }}>
                          {u.accessPolicy?.startDate} → {u.accessPolicy?.endDate}
                          <br />
                          {u.accessPolicy?.dailyStartTime}–{u.accessPolicy?.dailyEndTime} ({u.accessPolicy?.timeZone})
                        </td>
                        <td>
                          <div className="uam-row-actions">
                            <button type="button" className="uam-btn sm" onClick={() => openEditUser(u)} disabled={busy}>
                              <Edit3 size={12} /> {isFa ? 'ویرایش' : 'Edit'}
                            </button>
                            {u.status !== 'Active' ? (
                              <button type="button" className="uam-btn sm success" onClick={() => void handleStatusChange(u, 'Active')} disabled={busy}>
                                {isFa ? 'فعال‌سازی' : 'Activate'}
                              </button>
                            ) : (
                              <button type="button" className="uam-btn sm danger" onClick={() => void handleStatusChange(u, 'Suspended')} disabled={busy}>
                                {isFa ? 'تعلیق' : 'Suspend'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="uam-panel">
            <div style={{ fontWeight: 800, color: '#fff', marginBottom: 10 }}>
              {isFa ? 'دعوت‌نامه‌های پیش‌مجاز' : 'Pre-authorized Invites'}
            </div>
            <div className="uam-table-wrap">
              <table className="uam-table">
                <thead>
                  <tr>
                    <th>{isFa ? 'نام / ایمیل' : 'Invite / Email'}</th>
                    <th>{isFa ? 'وضعیت' : 'Claimed'}</th>
                    <th>{isFa ? 'نقش‌ها' : 'Roles'}</th>
                    <th>{isFa ? 'زمان‌بندی' : 'Schedule'}</th>
                    <th>{isFa ? 'حذف' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody>
                  {invites.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ color: 'var(--ts)', textAlign: 'center', padding: 20 }}>
                        {isFa ? 'دعوت‌نامه‌ای ثبت نشده است.' : 'No invites created yet.'}
                      </td>
                    </tr>
                  ) : (
                    invites.map((inv) => (
                      <tr key={inv.inviteId}>
                        <td>
                          <div style={{ fontWeight: 700, color: '#fff' }}>{inv.displayName}</div>
                          <div className="uam-mono" style={{ color: 'var(--ts)' }}>{inv.email}</div>
                        </td>
                        <td>
                          <span className={'uam-tag ' + (inv.claimed ? 'ok' : 'warn')}>
                            {inv.claimed ? (isFa ? 'استفاده‌شده' : 'Claimed') : (isFa ? 'در انتظار' : 'Pending')}
                          </span>
                        </td>
                        <td>
                          <div className="uam-row-actions">
                            {inv.roles.map((rid) => (
                              <span key={rid} className="uam-tag acc">{roleNameMap.get(rid) || rid}</span>
                            ))}
                          </div>
                        </td>
                        <td className="uam-mono" style={{ color: 'var(--ts)' }}>
                          {inv.accessPolicy?.startDate} → {inv.accessPolicy?.endDate}
                        </td>
                        <td>
                          <button type="button" className="uam-btn sm danger" onClick={() => void handleDeleteInvite(inv)} disabled={busy}>
                            <Trash2 size={12} /> {isFa ? 'حذف' : 'Delete'}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {tab === 'roles' && (
        <div className="uam-panel">
          <div className="uam-table-wrap">
            <table className="uam-table">
              <thead>
                <tr>
                  <th>{isFa ? 'نقش' : 'Role'}</th>
                  <th>{isFa ? 'توضیح' : 'Description'}</th>
                  <th>{isFa ? 'صفحات مجاز' : 'Pages'}</th>
                  <th>{isFa ? 'عملیات مجاز' : 'Actions'}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {roles.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ color: 'var(--ts)', textAlign: 'center', padding: 20 }}>
                      {isFa ? 'هنوز نقشی ساخته نشده است.' : 'No roles defined yet.'}
                    </td>
                  </tr>
                ) : (
                  roles.map((r) => (
                    <tr key={r.roleId}>
                      <td>
                        <div style={{ fontWeight: 700, color: '#fff' }}>{r.name}</div>
                        <div className="uam-mono" style={{ color: 'var(--ts)' }}>{r.roleId}</div>
                      </td>
                      <td style={{ color: 'var(--ts)' }}>{r.description || '—'}</td>
                      <td>
                        <span className="uam-tag acc">{r.permissions.pages.length} / {ALL_PAGE_IDS.length}</span>
                      </td>
                      <td>
                        <span className="uam-tag">{r.permissions.actions.length}</span>
                      </td>
                      <td>
                        <div className="uam-row-actions">
                          <button type="button" className="uam-btn sm" onClick={() => openRoleModal(r)} disabled={busy}>
                            <Edit3 size={12} /> {isFa ? 'ویرایش' : 'Edit'}
                          </button>
                          <button type="button" className="uam-btn sm danger" onClick={() => void handleDeleteRole(r)} disabled={busy}>
                            <Trash2 size={12} /> {isFa ? 'حذف' : 'Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'activity' && (
        <div className="uam-panel">
          <div className="uam-table-wrap">
            <table className="uam-table">
              <thead>
                <tr>
                  <th>{isFa ? 'زمان' : 'Time'}</th>
                  <th>{isFa ? 'کاربر' : 'User'}</th>
                  <th>{isFa ? 'رویداد' : 'Event'}</th>
                  <th>{isFa ? 'نتیجه' : 'Result'}</th>
                  <th>{isFa ? 'توضیح' : 'Description'}</th>
                </tr>
              </thead>
              <tbody>
                {activityLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ color: 'var(--ts)', textAlign: 'center', padding: 20 }}>
                      {isFa ? 'لاگی ثبت نشده است.' : 'No activity logs yet.'}
                    </td>
                  </tr>
                ) : (
                  activityLogs.map((l) => (
                    <tr key={l.logId}>
                      <td className="uam-mono" style={{ color: 'var(--ts)' }}>{l.timestamp || '—'}</td>
                      <td className="uam-mono">{l.userEmail || l.userId}</td>
                      <td><span className="uam-tag">{l.eventType}</span></td>
                      <td>
                        <span className={'uam-tag ' + (l.result === 'SUCCESS' ? 'ok' : l.result === 'DENIED' ? 'warn' : 'bad')}>
                          {l.result}
                        </span>
                      </td>
                      <td style={{ color: 'var(--ts)' }}>{l.description}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'audit' && (
        <div className="uam-panel">
          <div className="uam-table-wrap">
            <table className="uam-table">
              <thead>
                <tr>
                  <th>{isFa ? 'زمان' : 'Time'}</th>
                  <th>{isFa ? 'مدیر' : 'Admin'}</th>
                  <th>{isFa ? 'اقدام' : 'Action'}</th>
                  <th>{isFa ? 'هدف' : 'Target'}</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ color: 'var(--ts)', textAlign: 'center', padding: 20 }}>
                      {isFa ? 'گزارش آدیتی ثبت نشده است.' : 'No admin audit logs yet.'}
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((a) => (
                    <tr key={a.logId}>
                      <td className="uam-mono" style={{ color: 'var(--ts)' }}>{a.timestamp || '—'}</td>
                      <td className="uam-mono">{a.adminEmail}</td>
                      <td><span className="uam-tag acc">{a.action}</span></td>
                      <td className="uam-mono">{a.targetType}:{a.targetId}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showCreateUser && (
        <div className="uam-modal-bg">
          <form className="uam-modal" onSubmit={handleCreateUser}>
            <div className="uam-head">
              <div className="uam-title">{isFa ? 'افزودن یا دعوت کاربر' : 'Provision or Invite User'}</div>
              <button type="button" className="uam-btn sm" onClick={() => setShowCreateUser(false)}><X size={14} /></button>
            </div>

            <div className="uam-row-actions">
              <button
                type="button"
                className={'uam-tab' + (createMode === 'invite' ? ' active' : '')}
                onClick={() => setCreateMode('invite')}
              >
                {isFa ? 'دعوت‌نامه ایمیل (Google / تاییدشده)' : 'Pre-authorized Invite (Recommended)'}
              </button>
              <button
                type="button"
                className={'uam-tab' + (createMode === 'email-password' ? ' active' : '')}
                onClick={() => setCreateMode('email-password')}
              >
                {isFa ? 'ساخت مستقیم ایمیل/رمز عبور' : 'Create Email/Password Account'}
              </button>
            </div>

            <div className="uam-grid-2">
              <div className="uam-field">
                <label className="uam-label">{isFa ? 'نام نمایشی' : 'Display Name'}</label>
                <input className="uam-input" value={newName} onChange={(e) => setNewName(e.target.value)} required />
              </div>
              <div className="uam-field">
                <label className="uam-label">{isFa ? 'ایمیل' : 'Email'}</label>
                <input type="email" dir="ltr" className="uam-input" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} required />
              </div>
            </div>

            <div className="uam-grid-2">
              <div className="uam-field">
                <label className="uam-label">{isFa ? 'وضعیت اولیه' : 'Initial Status'}</label>
                <select className="uam-select" value={newStatus} onChange={(e) => setNewStatus(e.target.value as AccountStatus)}>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                  <option value="Suspended">Suspended</option>
                </select>
              </div>
              {createMode === 'email-password' && (
                <div className="uam-field">
                  <label className="uam-label">{isFa ? 'رمز عبور موقت (حداقل ۸ کاراکتر)' : 'Temporary Password (min 8 chars)'}</label>
                  <input type="password" dir="ltr" minLength={8} className="uam-input" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
                </div>
              )}
            </div>

            <div className="uam-field">
              <label className="uam-label">{isFa ? 'نقش‌ها' : 'Assigned Roles'}</label>
              <div className="uam-check-grid">
                {roles.map((r) => (
                  <label key={r.roleId} className="uam-check">
                    <input type="checkbox" checked={newRoles.includes(r.roleId)} onChange={() => setNewRoles((prev) => toggleArr(prev, r.roleId))} />
                    <span>{r.name}</span>
                  </label>
                ))}
                {roles.length === 0 && <span style={{ color: 'var(--ts)', fontSize: 11 }}>{isFa ? 'ابتدا یک نقش ایجاد کنید.' : 'Create a role first.'}</span>}
              </div>
            </div>

            <div className="uam-field">
              <label className="uam-label"><CalendarClock size={13} /> {isFa ? 'سیاست زمان‌بندی دسترسی' : 'Access Schedule Policy'}</label>
              <PolicyEditor value={newPolicy} onChange={setNewPolicy} isFa={isFa} />
            </div>

            <div className="uam-row-actions" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="uam-btn" onClick={() => setShowCreateUser(false)}>{isFa ? 'انصراف' : 'Cancel'}</button>
              <button type="submit" className="uam-btn primary" disabled={busy}>
                {busy && <Loader2 size={14} className="uam-spin" />}
                <span>{isFa ? 'ثبت' : 'Save'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {editingUser && (
        <div className="uam-modal-bg">
          <form className="uam-modal" onSubmit={handleSaveEditUser}>
            <div className="uam-head">
              <div className="uam-title">{isFa ? 'ویرایش دسترسی کاربر' : 'Edit User Access'}</div>
              <button type="button" className="uam-btn sm" onClick={() => setEditingUser(null)}><X size={14} /></button>
            </div>
            <div className="uam-mono" style={{ color: 'var(--ts)' }}>{editingUser.email}</div>

            <div className="uam-field">
              <label className="uam-label">{isFa ? 'نام نمایشی' : 'Display Name'}</label>
              <input className="uam-input" value={editName} onChange={(e) => setEditName(e.target.value)} required />
            </div>

            <div className="uam-field">
              <label className="uam-label">{isFa ? 'نقش‌ها' : 'Assigned Roles'}</label>
              <div className="uam-check-grid">
                {roles.map((r) => (
                  <label key={r.roleId} className="uam-check">
                    <input type="checkbox" checked={editRoles.includes(r.roleId)} onChange={() => setEditRoles((prev) => toggleArr(prev, r.roleId))} />
                    <span>{r.name}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="uam-field">
              <label className="uam-label">{isFa ? 'سیاست زمان‌بندی دسترسی' : 'Access Schedule Policy'}</label>
              <PolicyEditor value={editPolicy} onChange={setEditPolicy} isFa={isFa} />
            </div>

            <div className="uam-row-actions" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="uam-btn" onClick={() => setEditingUser(null)}>{isFa ? 'انصراف' : 'Cancel'}</button>
              <button type="submit" className="uam-btn primary" disabled={busy}>
                {busy && <Loader2 size={14} className="uam-spin" />}
                <span>{isFa ? 'ذخیره تغییرات' : 'Save Changes'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {showRoleModal && (
        <div className="uam-modal-bg">
          <form className="uam-modal" onSubmit={handleSaveRole}>
            <div className="uam-head">
              <div className="uam-title">
                {editingRole ? (isFa ? 'ویرایش نقش' : 'Edit Role') : (isFa ? 'ایجاد نقش جدید' : 'Create New Role')}
              </div>
              <button type="button" className="uam-btn sm" onClick={() => setShowRoleModal(false)}><X size={14} /></button>
            </div>

            <div className="uam-grid-2">
              <div className="uam-field">
                <label className="uam-label">{isFa ? 'نام نقش' : 'Role Name'}</label>
                <input className="uam-input" value={roleName} onChange={(e) => setRoleName(e.target.value)} required />
              </div>
              <div className="uam-field">
                <label className="uam-label">{isFa ? 'توضیح کوتاه' : 'Description'}</label>
                <input className="uam-input" value={roleDesc} onChange={(e) => setRoleDesc(e.target.value)} />
              </div>
            </div>

            <div className="uam-field">
              <label className="uam-label">{isFa ? 'صفحات مجاز' : 'Allowed Pages'}</label>
              <div className="uam-check-grid">
                {ALL_PAGE_IDS.map((pid) => (
                  <label key={pid} className="uam-check">
                    <input type="checkbox" checked={rolePages.includes(pid)} onChange={() => setRolePages((prev) => toggleArr(prev, pid))} />
                    <span>{isFa ? PAGE_METADATA[pid].labelFa : PAGE_METADATA[pid].labelEn}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="uam-field">
              <label className="uam-label">{isFa ? 'عملیات مجاز' : 'Allowed Actions'}</label>
              <div className="uam-check-grid">
                {SUPPORTED_ACTIONS.map((act) => (
                  <label key={act} className="uam-check">
                    <input type="checkbox" checked={roleActions.includes(act)} onChange={() => setRoleActions((prev) => toggleArr(prev, act))} />
                    <span>{isFa ? ACTION_METADATA[act].labelFa : ACTION_METADATA[act].labelEn}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="uam-row-actions" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="uam-btn" onClick={() => setShowRoleModal(false)}>{isFa ? 'انصراف' : 'Cancel'}</button>
              <button type="submit" className="uam-btn primary" disabled={busy}>
                {busy && <Loader2 size={14} className="uam-spin" />}
                <span>{isFa ? 'ذخیره نقش' : 'Save Role'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
