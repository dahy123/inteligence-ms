import { DatabaseSync } from 'node:sqlite'
import path from 'node:path'
import fs from 'node:fs'

const dataDirectory = path.join(process.cwd(), 'data')
fs.mkdirSync(dataDirectory, { recursive: true })

export const db = new DatabaseSync(path.join(dataDirectory, 'smart-capital.sqlite'))
db.exec('PRAGMA foreign_keys = ON')
db.exec('PRAGMA journal_mode = WAL')

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    mode TEXT NOT NULL DEFAULT 'worker',
    vip_level INTEGER NOT NULL DEFAULT 0,
    vip_expires_at TEXT,
    socials TEXT NOT NULL DEFAULT '{}',
    referral_code TEXT NOT NULL,
    referred_by INTEGER,
    joined_at TEXT NOT NULL,
    FOREIGN KEY (referred_by) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS wallets (
    user_id INTEGER PRIMARY KEY,
    balance INTEGER NOT NULL DEFAULT 0,
    total_earned INTEGER NOT NULL DEFAULT 0,
    total_withdrawn INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    label TEXT NOT NULL,
    amount INTEGER NOT NULL,
    status TEXT NOT NULL,
    date TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS payment_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    direction TEXT NOT NULL,
    operator TEXT NOT NULL,
    phone TEXT NOT NULL,
    amount INTEGER NOT NULL,
    proof_path TEXT,
    status TEXT NOT NULL DEFAULT 'En attente',
    created_at TEXT NOT NULL,
    processed_at TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS campaigns (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    network TEXT NOT NULL,
    action TEXT NOT NULL,
    url TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    budget INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'En cours',
    progress INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS campaign_claims (
    campaign_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    proof_url TEXT,
    status TEXT NOT NULL DEFAULT 'En attente',
    created_at TEXT NOT NULL,
    PRIMARY KEY (campaign_id, user_id),
    FOREIGN KEY (campaign_id) REFERENCES campaigns(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS daily_claims (
    user_id INTEGER NOT NULL,
    claim_date TEXT NOT NULL,
    task_id TEXT NOT NULL,
    created_at TEXT NOT NULL,
    PRIMARY KEY (user_id, claim_date, task_id),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS social_verifications (
    user_id INTEGER NOT NULL,
    provider TEXT NOT NULL,
    provider_account_id TEXT NOT NULL UNIQUE,
    display_name TEXT,
    profile_url TEXT,
    verified_at TEXT NOT NULL,
    PRIMARY KEY (user_id, provider),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );
`)

const socialColumns = db.prepare(`PRAGMA table_info(social_verifications)`).all()
if (!socialColumns.some((column) => column.name === 'status')) {
  db.exec(`ALTER TABLE social_verifications ADD COLUMN status TEXT NOT NULL DEFAULT 'verified'`)
}
if (!socialColumns.some((column) => column.name === 'verification_code')) {
  db.exec(`ALTER TABLE social_verifications ADD COLUMN verification_code TEXT`)
}

const taskIdMigration = [
  ['yt-1', 'gift-1'],
  ['fb-1', 'gift-2'],
  ['sh-1', 'gift-3'],
  ['yt-2', 'gift-4'],
  ['tt-1', 'gift-5'],
  ['ig-1', 'gift-6'],
  ['sh-2', 'gift-7'],
  ['fb-2', 'gift-8'],
  ['yt-3', 'gift-9'],
  ['tt-2', 'gift-10'],
  ['ig-2', 'gift-11'],
]
const migrateTaskId = db.prepare(`UPDATE daily_claims SET task_id = ? WHERE task_id = ?`)
for (const [oldId, newId] of taskIdMigration) migrateTaskId.run(newId, oldId)
