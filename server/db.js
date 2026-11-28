import { AsyncLocalStorage } from 'node:async_hooks'
import { DatabaseSync } from 'node:sqlite'
import fs from 'node:fs'
import path from 'node:path'
import { Pool } from 'pg'

const dataDirectory = path.join(process.cwd(), 'data')
const databaseUrl = process.env.DATABASE_URL
const transactionContext = new AsyncLocalStorage()
let sqliteQueue = Promise.resolve()

// Supabase signs its database certificates with its own CA, which is not in Node's default
// trust store. Provide it (Database settings -> SSL Configuration -> Download certificate)
// in DATABASE_SSL_CA so the connection stays encrypted and verified.
function postgresSslOptions() {
  if (process.env.NODE_ENV !== 'production') return undefined
  const ca = process.env.DATABASE_SSL_CA?.replace(/\\n/g, '\n')
  if (!ca) {
    throw new Error('Set DATABASE_SSL_CA to the Supabase CA certificate (PEM) to verify the database connection.')
  }
  return { ca, rejectUnauthorized: true }
}
const postgres = databaseUrl
  ? new Pool({
      connectionString: databaseUrl,
      ssl: postgresSslOptions(),
    })
  : null
postgres?.on('error', (error) => console.error('Unexpected PostgreSQL pool error:', error))
const sqlite = postgres ? null : createSqliteDatabase()

function createSqliteDatabase() {
  fs.mkdirSync(dataDirectory, { recursive: true })
  const database = new DatabaseSync(path.join(dataDirectory, 'smart-capital.sqlite'))
  database.exec('PRAGMA foreign_keys = ON')
  database.exec('PRAGMA journal_mode = WAL')
  database.exec(`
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
      status TEXT NOT NULL DEFAULT 'verified',
      verification_code TEXT,
      PRIMARY KEY (user_id, provider),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `)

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
  const migrateTaskId = database.prepare(
    'UPDATE daily_claims SET task_id = ? WHERE task_id = ?',
  )
  for (const [oldId, newId] of taskIdMigration) migrateTaskId.run(newId, oldId)

  const socialColumns = database.prepare('PRAGMA table_info(social_verifications)').all()
  if (!socialColumns.some((column) => column.name === 'status')) {
    database.exec(
      "ALTER TABLE social_verifications ADD COLUMN status TEXT NOT NULL DEFAULT 'verified'",
    )
  }
  if (!socialColumns.some((column) => column.name === 'verification_code')) {
    database.exec('ALTER TABLE social_verifications ADD COLUMN verification_code TEXT')
  }

  const addMissingColumns = (table, columns) => {
    const existing = database.prepare(`PRAGMA table_info(${table})`).all().map((column) => column.name)
    for (const [name, definition] of columns) {
      if (!existing.includes(name)) database.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${definition}`)
    }
  }
  // Members sign up with their phone number only: email becomes optional (admins keep theirs).
  const emailColumn = database.prepare('PRAGMA table_info(users)').all().find((column) => column.name === 'email')
  if (emailColumn?.notnull) {
    const { sql } = database.prepare(`SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'users'`).get()
    database.exec('PRAGMA foreign_keys = OFF')
    database.exec('BEGIN')
    try {
      database.exec(sql
        .replace(/CREATE TABLE\s+(IF NOT EXISTS\s+)?"?users"?/i, 'CREATE TABLE users_rebuild')
        .replace(/email\s+TEXT\s+NOT\s+NULL\s+UNIQUE/i, 'email TEXT UNIQUE'))
      database.exec('INSERT INTO users_rebuild SELECT * FROM users')
      database.exec('DROP TABLE users')
      database.exec('ALTER TABLE users_rebuild RENAME TO users')
      database.exec('COMMIT')
    } catch (error) {
      database.exec('ROLLBACK')
      throw error
    } finally {
      database.exec('PRAGMA foreign_keys = ON')
    }
  }

  addMissingColumns('users', [
    ['role', "TEXT NOT NULL DEFAULT 'member'"],
    ['must_change_password', 'INTEGER NOT NULL DEFAULT 0'],
  ])
  addMissingColumns('payment_requests', [
    ['transaction_id', 'INTEGER REFERENCES transactions(id)'],
    ['decided_by', 'INTEGER REFERENCES users(id)'],
    ['decision_note', 'TEXT'],
    ['payout_reference', 'TEXT'],
    ['transaction_reference', 'TEXT'],
    ['merchant_number', 'TEXT'],
    ['fee', 'INTEGER NOT NULL DEFAULT 0'],
  ])
  database.exec(`
    CREATE TABLE IF NOT EXISTS payment_operators (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      merchant_number TEXT NOT NULL DEFAULT '',
      account_name TEXT NOT NULL DEFAULT '',
      enabled INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT,
      updated_by INTEGER REFERENCES users(id)
    );
    INSERT OR IGNORE INTO payment_operators (id, name) VALUES
      ('mvola', 'MVola'), ('orange', 'Orange Money'), ('airtel', 'Airtel Money');
    CREATE TABLE IF NOT EXISTS referral_commissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      referrer_id INTEGER NOT NULL REFERENCES users(id),
      referred_id INTEGER NOT NULL REFERENCES users(id),
      vip_level INTEGER NOT NULL,
      base_amount INTEGER NOT NULL,
      amount INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS referral_commissions_referrer_idx
      ON referral_commissions (referrer_id, id);
  `)
  database.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS payment_requests_reference_idx
      ON payment_requests (operator, transaction_reference)
      WHERE direction = 'recharge' AND status <> 'Refusé' AND transaction_reference IS NOT NULL
  `)

  return database
}

function toPostgresPlaceholders(sql) {
  let index = 0
  return sql.replace(/\?/g, () => `$${++index}`)
}

function query(sql, params = []) {
  const client = transactionContext.getStore() || postgres
  return client.query(toPostgresPlaceholders(sql), params)
}

function withSqliteLock(work) {
  const previous = sqliteQueue
  let release
  sqliteQueue = new Promise((resolve) => {
    release = resolve
  })

  return previous.then(() => Promise.resolve().then(work).finally(release))
}

function runSqliteQuery(work) {
  return transactionContext.getStore() === 'sqlite'
    ? Promise.resolve(work())
    : withSqliteLock(work)
}

// Same statements as supabase/migrations/20261126000000_admin_space.sql and
// 20261127000000_payment_operators.sql, 20261128000000_referral_commissions.sql and
// 20261128120000_optional_member_email.sql and 20261128140000_withdrawal_fee.sql, so a deploy never
// runs code that expects columns the production database does not have yet.
const postgresSchemaUpdates = `
  ALTER TABLE public.users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'member';
  ALTER TABLE public.users
    ADD COLUMN IF NOT EXISTS must_change_password INTEGER NOT NULL DEFAULT 0;
  ALTER TABLE public.payment_requests
    ADD COLUMN IF NOT EXISTS transaction_id INTEGER REFERENCES public.transactions(id),
    ADD COLUMN IF NOT EXISTS decided_by INTEGER REFERENCES public.users(id),
    ADD COLUMN IF NOT EXISTS decision_note TEXT,
    ADD COLUMN IF NOT EXISTS payout_reference TEXT,
    ADD COLUMN IF NOT EXISTS transaction_reference TEXT;
  CREATE UNIQUE INDEX IF NOT EXISTS payment_requests_reference_idx
    ON public.payment_requests (operator, transaction_reference)
    WHERE direction = 'recharge' AND status <> 'Refusé' AND transaction_reference IS NOT NULL;
  CREATE INDEX IF NOT EXISTS payment_requests_status_idx
    ON public.payment_requests (status, direction, id);
  CREATE TABLE IF NOT EXISTS public.payment_operators (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    merchant_number TEXT NOT NULL DEFAULT '',
    account_name TEXT NOT NULL DEFAULT '',
    enabled INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT,
    updated_by INTEGER REFERENCES public.users(id)
  );
  INSERT INTO public.payment_operators (id, name) VALUES
    ('mvola', 'MVola'), ('orange', 'Orange Money'), ('airtel', 'Airtel Money')
  ON CONFLICT (id) DO NOTHING;
  ALTER TABLE public.payment_operators ENABLE ROW LEVEL SECURITY;
  ALTER TABLE public.payment_requests ADD COLUMN IF NOT EXISTS merchant_number TEXT;
  CREATE TABLE IF NOT EXISTS public.referral_commissions (
    id SERIAL PRIMARY KEY,
    referrer_id INTEGER NOT NULL REFERENCES public.users(id),
    referred_id INTEGER NOT NULL REFERENCES public.users(id),
    vip_level INTEGER NOT NULL,
    base_amount INTEGER NOT NULL,
    amount INTEGER NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS referral_commissions_referrer_idx
    ON public.referral_commissions (referrer_id, id);
  ALTER TABLE public.referral_commissions ENABLE ROW LEVEL SECURITY;
  ALTER TABLE public.users ALTER COLUMN email DROP NOT NULL;
  ALTER TABLE public.payment_requests ADD COLUMN IF NOT EXISTS fee INTEGER NOT NULL DEFAULT 0;
`

export async function ensureSchema() {
  if (postgres) await postgres.query(postgresSchemaUpdates)
}

export const db = {
  isPostgres: Boolean(postgres),

  prepare(sql) {
    if (!postgres) {
      const statement = sqlite.prepare(sql)
      return {
        get: (...params) => runSqliteQuery(() => statement.get(...params)),
        all: (...params) => runSqliteQuery(() => statement.all(...params)),
        run: (...params) => runSqliteQuery(() => statement.run(...params)),
      }
    }

    return {
      get: async (...params) => {
        const result = await query(sql, params)
        return result.rows[0]
      },
      all: async (...params) => {
        const result = await query(sql, params)
        return result.rows
      },
      run: async (...params) => {
        const insertTable = sql.match(
          /^\s*INSERT\s+INTO\s+(users|transactions|payment_requests|campaigns)\b/i,
        )?.[1]
        const statement = insertTable && !/\bRETURNING\b/i.test(sql)
          ? `${sql.trim().replace(/;$/, '')} RETURNING id`
          : sql
        const result = await query(statement, params)
        return {
          changes: result.rowCount,
          lastInsertRowid: result.rows[0]?.id,
        }
      },
    }
  },

  exec(sql) {
    if (!postgres) return runSqliteQuery(() => sqlite.exec(sql))
    return query(sql)
  },

  async transaction(work) {
    if (!postgres) {
      return withSqliteLock(async () => {
        sqlite.exec('BEGIN')
        try {
          const result = await transactionContext.run('sqlite', work)
          sqlite.exec('COMMIT')
          return result
        } catch (error) {
          sqlite.exec('ROLLBACK')
          throw error
        }
      })
    }

    const client = await postgres.connect()
    try {
      await client.query('BEGIN')
      const result = await transactionContext.run(client, work)
      await client.query('COMMIT')
      return result
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  },
}
