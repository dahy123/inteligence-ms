// Usage : npm run make-admin -- membre@exemple.mg
// Donne le rôle admin à un compte existant (base locale, ou Supabase si DATABASE_URL est défini).
import 'dotenv/config'
import { db, ensureSchema } from './db.js'

const email = process.argv[2]?.trim().toLowerCase()
if (!email) {
  console.error('Usage : npm run make-admin -- membre@exemple.mg')
  process.exit(1)
}

await ensureSchema()
const result = await db.prepare(`UPDATE users SET role = 'admin' WHERE email = ?`).run(email)
if (result.changes !== 1) {
  console.error(`Aucun compte trouvé pour ${email}. Inscrivez-vous d’abord dans l’application.`)
  process.exit(1)
}
console.log(`${email} est maintenant administrateur.`)
process.exit(0)
