import Database from 'better-sqlite3';
import { join } from 'path';
import { mkdirSync } from 'fs';
import bcrypt from 'bcryptjs';

let _db: any = null;

export function db() {
  if (_db) return _db;
  const dir = join(process.cwd(), 'data');
  try { mkdirSync(dir, { recursive: true }); } catch {}
  _db = new Database(join(dir, 'bazaar.db'));
  _db.pragma('journal_mode = WAL');
  _db.exec([
    "CREATE TABLE IF NOT EXISTS users (",
    " id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL,",
    " password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'user',",
    " access_from_date TEXT, access_to_date TEXT, access_from_time TEXT, access_to_time TEXT,",
    " created_at TEXT DEFAULT CURRENT_TIMESTAMP);",
    "CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, user_id INTEGER NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP, expires_at TEXT NOT NULL, FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE);",
    "CREATE TABLE IF NOT EXISTS activity_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, user_email TEXT, event_type TEXT NOT NULL, result TEXT NOT NULL, description TEXT, metadata TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);",
    "CREATE TABLE IF NOT EXISTS admin_audit_logs (id INTEGER PRIMARY KEY AUTOINCREMENT, admin_id INTEGER, admin_email TEXT, action TEXT NOT NULL, target_type TEXT NOT NULL, target_id TEXT, before_json TEXT, after_json TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);"
  ].join(' '));

  try { _db.exec("ALTER TABLE users ADD COLUMN status TEXT NOT NULL DEFAULT 'active'"); } catch {}
  try { _db.exec("ALTER TABLE users ADD COLUMN permitted_pages TEXT"); } catch {}
  try { _db.exec("ALTER TABLE users ADD COLUMN permitted_weekdays TEXT"); } catch {}
  try {
    _db.prepare("UPDATE users SET permitted_pages = ? WHERE permitted_pages IS NULL AND role = 'admin'").run(JSON.stringify(['*']));
    _db.prepare("UPDATE users SET permitted_pages = ? WHERE permitted_pages IS NULL AND role != 'admin'").run(JSON.stringify(['/', '/asset/*', '/settings']));
  } catch {}

  const admin = _db.prepare('SELECT id FROM users WHERE role = ?').get('admin');
  if (!admin) {
    const hash = bcrypt.hashSync('admin123', 10);
    _db.prepare("INSERT INTO users (email, name, password_hash, role, status, permitted_pages) VALUES (?,?,?,?,?,?)").run(
      'admin@bazaar.local', 'Admin', hash, 'admin', 'active', JSON.stringify(['*'])
    );
    console.log('  Admin seeded: admin@bazaar.local / admin123');
  }
  return _db;
}