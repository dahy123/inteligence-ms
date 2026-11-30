import { createPool } from 'mysql2'
import fs from 'node:fs'
import path from 'node:path'

const dataDirectory = path.join(process.cwd(), 'data')

// Configuration MySQL pour l'hébergement 02Switch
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

// Création du pool de connexions MySQL
const pool = createPool(mysqlConfig)

function query(sql, params = []) {
  return new Promise((resolve, reject) => {
    pool.execute(sql, params, (error, results) => {
      if (error) return reject(error)
      resolve(results)
    })
  })
}

// Drape pour identifier que c'est MySQL
const db = {
  isMySQL: true,

  // Préparer une statement (MySQL2 utilise des ? nativement)
  prepare(sql) {
    return {
      get: (...params) => query(sql, params).then(([results]) => results[0]),
      all: (...params) => query(sql, params).then(([results]) => results),
      run: (...params) => {
        return query(sql, params).then(([results]) => {
          const insertMatch = sql.match(/^\\s*INSERT\\s+INTO\\s+(\\w+)/i)
          const table = insertMatch ? insertMatch[1] : null
          let lastId = null

          if (table && !sql.match(/\bRETURNING\b/i)) {
            lastId = results.insertId
          }

          return {
            changes: results.affectedRows,
            lastInsertRowid: lastId,
          }
        })
      },
    }
  },

  // Exécuter une requête SQL brute
  exec(sql) {
    return query(sql)
  },

  // Transaction MySQL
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
};

// Fonction pour assurer que le schéma est à jour
// NOTE: Pour une première installation, crée les tables via phpMyAdmin de 02Switch,
// puis exécute ce script une fois pour ajouter les colonnes manquantes
export async function ensureSchema() {
  try {
    // Colonnes à ajouter à la table users si elles n'existent pas
    await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT \'member\'')
    await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password INTEGER NOT NULL DEFAULT 0')

    // Colonnes à ajouter à payment_requests si elles n'existent pas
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
}