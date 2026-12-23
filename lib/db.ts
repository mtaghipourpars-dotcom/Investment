import bcrypt from 'bcryptjs';
import type {
  AlertRecord,
  PortfolioTx,
  RiskProfileRecord,
  SavedModelRecord,
  UserCareerRecord,
} from './types';

// MOCKED — in-memory database (better-sqlite3 removed for AI Studio compatibility; data resets on container restart)
// Swap with PostgreSQL/TimescaleDB + Redis repository adapters for 1,000+ concurrent production scale.

interface UserRow {
  id: number;
  email: string;
  name: string;
  password_hash: string;
  role: string;
  status: string;
  permitted_pages: string | null;
  permitted_weekdays: string | null;
  access_from_date: string | null;
  access_to_date: string | null;
  access_from_time: string | null;
  access_to_time: string | null;
  created_at: string;
}

interface SessionRow {
  id: string;
  user_id: number;
  created_at: string;
  expires_at: string;
}

interface ActivityLogRow {
  id: number;
  user_id: number | null;
  user_email: string | null;
  event_type: string;
  result: string;
  description: string | null;
  metadata: string | null;
  created_at: string;
}

interface AuditLogRow {
  id: number;
  admin_id: number | null;
  admin_email: string | null;
  action: string;
  target_type: string;
  target_id: string | null;
  before_json: string | null;
  after_json: string | null;
  created_at: string;
}

export interface MemoryStore {
  users: UserRow[];
  sessions: Map<string, SessionRow>;
  activity_logs: ActivityLogRow[];
  admin_audit_logs: AuditLogRow[];
  risk_profiles: Map<number, RiskProfileRecord>;
  portfolio_txs: PortfolioTx[];
  watchlists: Map<number, Set<string>>;
  saved_models: SavedModelRecord[];
  careers: Map<number, UserCareerRecord>;
  alerts: AlertRecord[];
  nextUserId: number;
  nextActivityId: number;
  nextAuditId: number;
  nextTxId: number;
  nextModelId: number;
  nextAlertId: number;
}

const g = globalThis as typeof globalThis & { __bazaarMemoryDb?: MemoryStore };

export function getStore(): MemoryStore {
  if (!g.__bazaarMemoryDb) {
    const hash = bcrypt.hashSync('admin123', 10);
    g.__bazaarMemoryDb = {
      users: [
        {
          id: 1,
          email: 'admin@bazaar.local',
          name: 'Admin',
          password_hash: hash,
          role: 'admin',
          status: 'active',
          permitted_pages: JSON.stringify(['*']),
          permitted_weekdays: null,
          access_from_date: null,
          access_to_date: null,
          access_from_time: null,
          access_to_time: null,
          created_at: new Date().toISOString(),
        },
      ],
      sessions: new Map(),
      activity_logs: [],
      admin_audit_logs: [],
      risk_profiles: new Map(),
      portfolio_txs: [],
      watchlists: new Map(),
      saved_models: [],
      careers: new Map(),
      alerts: [],
      nextUserId: 2,
      nextActivityId: 1,
      nextAuditId: 1,
      nextTxId: 1,
      nextModelId: 1,
      nextAlertId: 1,
    };
  }
  const s = g.__bazaarMemoryDb;
  // Ensure newly added collections exist if upgrading an already-warm globalThis store
  if (!s.risk_profiles) s.risk_profiles = new Map();
  if (!s.portfolio_txs) s.portfolio_txs = [];
  if (!s.watchlists) s.watchlists = new Map();
  if (!s.saved_models) s.saved_models = [];
  if (!s.careers) s.careers = new Map();
  if (!s.alerts) s.alerts = [];
  if (!s.nextTxId) s.nextTxId = 1;
  if (!s.nextModelId) s.nextModelId = 1;
  if (!s.nextAlertId) s.nextAlertId = 1;
  return s;
}

function projectUser(u: UserRow) {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    status: u.status,
    permitted_pages: u.permitted_pages,
    permitted_weekdays: u.permitted_weekdays,
    access_from_date: u.access_from_date,
    access_to_date: u.access_to_date,
    access_from_time: u.access_from_time,
    access_to_time: u.access_to_time,
    created_at: u.created_at,
  };
}

const mockDb = {
  pragma() {
    return null;
  },
  exec() {
    return mockDb;
  },
  prepare(rawSql: string) {
    const sql = rawSql.replace(/\s+/g, ' ').trim();
    const upper = sql.toUpperCase();

    return {
      get(...args: any[]) {
        const s = getStore();

        if (upper.startsWith('SELECT') && upper.includes('FROM SESSIONS S JOIN USERS U')) {
          const sid = String(args[0] ?? '');
          const sess = s.sessions.get(sid);
          if (!sess) return undefined;
          const user = s.users.find((u) => u.id === sess.user_id);
          if (!user) return undefined;
          return {
            ...projectUser(user),
            expires_at: sess.expires_at,
            sid: sess.id,
          };
        }

        if (upper.startsWith('SELECT') && upper.includes('FROM USERS WHERE EMAIL = ?')) {
          const email = String(args[0] ?? '').trim().toLowerCase();
          const user = s.users.find((u) => u.email.trim().toLowerCase() === email);
          return user ? { ...user } : undefined;
        }

        if (upper.startsWith('SELECT') && upper.includes('FROM USERS WHERE ID = ?')) {
          const id = Number(args[0]);
          const user = s.users.find((u) => u.id === id);
          return user ? { ...user } : undefined;
        }

        if (upper.startsWith('SELECT') && upper.includes('FROM USERS WHERE ROLE = ?')) {
          const role = String(args[0] ?? '');
          const user = s.users.find((u) => u.role === role);
          return user ? { id: user.id } : undefined;
        }

        return undefined;
      },

      all(...args: any[]) {
        const s = getStore();

        if (upper.startsWith('SELECT') && upper.includes('FROM USERS')) {
          return [...s.users].sort((a, b) => b.id - a.id).map(projectUser);
        }

        if (upper.startsWith('SELECT') && upper.includes('FROM ADMIN_AUDIT_LOGS')) {
          const limit = Number(args[0] ?? 100);
          return [...s.admin_audit_logs].sort((a, b) => b.id - a.id).slice(0, limit);
        }

        if (upper.startsWith('SELECT') && upper.includes('FROM ACTIVITY_LOGS')) {
          const limit = Number(args[0] ?? 100);
          return [...s.activity_logs].sort((a, b) => b.id - a.id).slice(0, limit);
        }

        return [];
      },

      run(...args: any[]) {
        const s = getStore();

        if (upper.startsWith('INSERT INTO SESSIONS')) {
          const [id, user_id, expires_at] = args;
          s.sessions.set(String(id), {
            id: String(id),
            user_id: Number(user_id),
            created_at: new Date().toISOString(),
            expires_at: String(expires_at),
          });
          return { changes: 1, lastInsertRowid: 0 };
        }

        if (upper.startsWith('DELETE FROM SESSIONS WHERE ID = ?')) {
          const existed = s.sessions.delete(String(args[0] ?? ''));
          return { changes: existed ? 1 : 0, lastInsertRowid: 0 };
        }

        if (upper.startsWith('INSERT INTO ACTIVITY_LOGS')) {
          const [user_id, user_email, event_type, result, description, created_at] = args;
          const id = s.nextActivityId++;
          s.activity_logs.push({
            id,
            user_id: user_id ?? null,
            user_email: user_email ?? null,
            event_type: String(event_type),
            result: String(result),
            description: description ?? null,
            metadata: null,
            created_at: created_at ? String(created_at) : new Date().toISOString(),
          });
          return { changes: 1, lastInsertRowid: id };
        }

        if (upper.startsWith('INSERT INTO ADMIN_AUDIT_LOGS')) {
          const [admin_id, admin_email, action, target_type, target_id, before_json, after_json, created_at] = args;
          const id = s.nextAuditId++;
          s.admin_audit_logs.push({
            id,
            admin_id: admin_id ?? null,
            admin_email: admin_email ?? null,
            action: String(action),
            target_type: String(target_type),
            target_id: target_id ?? null,
            before_json: before_json ?? null,
            after_json: after_json ?? null,
            created_at: created_at ? String(created_at) : new Date().toISOString(),
          });
          return { changes: 1, lastInsertRowid: id };
        }

        if (upper.startsWith('INSERT INTO USERS')) {
          const email = String(args[0] ?? '').trim().toLowerCase();
          if (s.users.some((u) => u.email.trim().toLowerCase() === email)) {
            throw new Error('UNIQUE constraint failed: users.email');
          }
          const id = s.nextUserId++;
          const [
            ,
            name,
            password_hash,
            role,
            status,
            permitted_pages,
            permitted_weekdays,
            access_from_date,
            access_to_date,
            access_from_time,
            access_to_time,
          ] = args;
          s.users.push({
            id,
            email,
            name: String(name ?? ''),
            password_hash: String(password_hash ?? ''),
            role: String(role || 'user'),
            status: String(status || 'active'),
            permitted_pages: permitted_pages ?? null,
            permitted_weekdays: permitted_weekdays ?? null,
            access_from_date: access_from_date ?? null,
            access_to_date: access_to_date ?? null,
            access_from_time: access_from_time ?? null,
            access_to_time: access_to_time ?? null,
            created_at: new Date().toISOString(),
          });
          return { changes: 1, lastInsertRowid: id };
        }

        if (upper.startsWith('UPDATE USERS SET ')) {
          const setClause = sql.slice(sql.toUpperCase().indexOf('SET ') + 4, sql.toUpperCase().indexOf(' WHERE '));
          const cols = setClause.split(',').map((part) => part.split('=')[0].trim());
          const id = Number(args[args.length - 1]);
          const user = s.users.find((u) => u.id === id);
          if (!user) return { changes: 0, lastInsertRowid: 0 };
          cols.forEach((col, idx) => {
            (user as any)[col] = args[idx];
          });
          return { changes: 1, lastInsertRowid: id };
        }

        if (upper.startsWith('DELETE FROM USERS WHERE ID')) {
          const id = Number(args[0]);
          const prevLen = s.users.length;
          s.users = s.users.filter((u) => u.id !== id);
          for (const [sid, sess] of s.sessions.entries()) {
            if (sess.user_id === id) s.sessions.delete(sid);
          }
          return { changes: prevLen - s.users.length, lastInsertRowid: 0 };
        }

        return { changes: 0, lastInsertRowid: 0 };
      },
    };
  },
};

export function db() {
  getStore();
  return mockDb;
}