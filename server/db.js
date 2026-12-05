import { createPool } from 'mysql2/promise'
import path from 'node:path'

const mysqlConfig = {
  host: process.env.MYSQL_HOST || 'localhost',
  port: Number(process.env.MYSQL_PORT) || 3306,
  user: process.env.MYSQL_USER,
  password: process.env.MYSQL_PASSWORD,
  database: process.env.MYSQL_DATABASE,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
}

const pool = createPool(mysqlConfig)

async function query(sql, params = []) {
  const [results] = await pool.execute(sql, params)
  return results
}

export const db = {
  isMySQL: true,

  prepare(sql) {
    return {
      get: (...params) => query(sql, params).then((results) =>
        Array.isArray(results) ? results[0] : results),
      all: (...params) => query(sql, params).then((results) =>
        Array.isArray(results) ? results : [results]),
      run: (...params) => {
        return query(sql, params).then((results) => {
          const header = Array.isArray(results) ? null : results
          const insertMatch = sql.match(/^\s*INSERT\s+INTO\s+(\w+)/i)
          const table = insertMatch ? insertMatch[1] : null
          let lastId = null

          if (table && !sql.match(/\bRETURNING\b/i) && header) {
            lastId = header.insertId
          }

          return {
            changes: header ? header.affectedRows : 0,
            lastInsertRowid: lastId,
          }
        })
      },
    }
  },

  exec(sql) {
    return query(sql)
  },

  async transaction(work) {
    const connection = await pool.getConnection()
    try {
      await connection.beginTransaction()
      const result = await work(connection)
      await connection.commit()
      return result
    } catch (error) {
      await connection.rollback()
      throw error
    } finally {
      connection.release()
    }
  },
}

export async function ensureSchema() {
  try {
    await query("ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'member'")
    await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password INTEGER NOT NULL DEFAULT 0')

    await query('ALTER TABLE payment_requests ADD COLUMN IF NOT EXISTS transaction_id INTEGER')
    await query('ALTER TABLE payment_requests ADD COLUMN IF NOT EXISTS decided_by INTEGER')
    await query('ALTER TABLE payment_requests ADD COLUMN IF NOT EXISTS decision_note TEXT')
    await query('ALTER TABLE payment_requests ADD COLUMN IF NOT EXISTS payout_reference TEXT')
    await query('ALTER TABLE payment_requests ADD COLUMN IF NOT EXISTS transaction_reference TEXT')
    await query('ALTER TABLE payment_requests ADD COLUMN IF NOT EXISTS fee INTEGER NOT NULL DEFAULT 0')

    console.log('Schema update completed - colonnes ajoutées')
  } catch (error) {
    console.error('Erreur lors de la mise à jour du schéma:', error.message)
  }
}
