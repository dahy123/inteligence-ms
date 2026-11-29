import 'dotenv/config'
import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import multer from 'multer'
import path from 'node:path'
import fs from 'node:fs'
import crypto from 'node:crypto'
import { db, ensureSchema } from './db.js'
import { TASKS } from './tasks.js'
import {
  DEFAULT_ADMIN_PASSWORD,
  DEFAULT_ADMINS,
  MAX_AVAILABLE_VIP_LEVEL,
  REFERRAL_COMMISSION_RATE,
  UPGRADE_REFUND_RATE,
  VIP_DURATION_DAYS,
  WITHDRAW_CLOSE_HOUR,
  WITHDRAW_FEE_RATE,
  WITHDRAW_MIN,
  WITHDRAW_OPEN_HOUR,
  VIP_LEVELS,
} from './config.js'

const app = express()
const port = Number(process.env.PORT || 3001)
if (process.env.NODE_ENV === 'production') {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL must point to the Supabase PostgreSQL connection pooler.')
  }
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('Set JWT_SECRET to a random secret of at least 32 characters.')
  }
  if (!process.env.CLIENT_ORIGIN) {
    throw new Error('Set CLIENT_ORIGIN to the deployed frontend origin.')
  }
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('Configure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY for private proof storage.')
  }
}
const jwtSecret = process.env.JWT_SECRET || 'change-this-secret-before-production'
const uploadsDirectory = path.join(process.cwd(), 'data', 'uploads')
fs.mkdirSync(uploadsDirectory, { recursive: true })
const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/$/, '')
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const proofBucket = process.env.SUPABASE_STORAGE_BUCKET || 'payment-proofs'
const remoteProofStorage = Boolean(supabaseUrl && supabaseServiceRoleKey)

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173', credentials: true }))
app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())

const upload = multer({
  ...(remoteProofStorage ? { storage: multer.memoryStorage() } : { dest: uploadsDirectory }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_request, file, callback) => {
    const allowed = file.mimetype.startsWith('image/')
    const error = allowed ? null : Object.assign(
      new Error('La preuve doit être une image.'),
      { statusCode: 400 },
    )
    callback(error, allowed)
  },
})

async function storeProof(file) {
  if (!remoteProofStorage) return file.path

  const extension = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '')
  const objectPath = `${crypto.randomUUID()}${extension}`
  const result = await fetch(
    `${supabaseUrl}/storage/v1/object/${encodeURIComponent(proofBucket)}/${objectPath}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${supabaseServiceRoleKey}`,
        apikey: supabaseServiceRoleKey,
        'Content-Type': file.mimetype,
        'x-upsert': 'false',
      },
      body: file.buffer,
      signal: AbortSignal.timeout(15000),
    },
  )
  if (!result.ok) {
    throw new Error(`Impossible d’enregistrer la preuve dans Supabase Storage (${result.status}).`)
  }
  return `supabase:${proofBucket}/${objectPath}`
}

async function removeProof(proofPath) {
  if (!proofPath) return
  if (!proofPath.startsWith('supabase:')) {
    if (fs.existsSync(proofPath)) fs.unlinkSync(proofPath)
    return
  }

  const objectPath = proofPath.slice('supabase:'.length)
  const result = await fetch(
    `${supabaseUrl}/storage/v1/object/${objectPath.split('/').map(encodeURIComponent).join('/')}`,
    {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${supabaseServiceRoleKey}`,
        apikey: supabaseServiceRoleKey,
      },
      signal: AbortSignal.timeout(15000),
    },
  )
  if (!result.ok) {
    throw new Error(`Impossible de supprimer la preuve Supabase (${result.status}).`)
  }
}

async function readProof(proofPath) {
  if (!proofPath.startsWith('supabase:')) {
    if (!fs.existsSync(proofPath)) return null
    return { body: fs.readFileSync(proofPath), contentType: 'application/octet-stream' }
  }

  const objectPath = proofPath.slice('supabase:'.length)
  const result = await fetch(
    `${supabaseUrl}/storage/v1/object/${objectPath.split('/').map(encodeURIComponent).join('/')}`,
    {
      headers: {
        Authorization: `Bearer ${supabaseServiceRoleKey}`,
        apikey: supabaseServiceRoleKey,
      },
      signal: AbortSignal.timeout(15000),
    },
  )
  if (result.status === 404 || result.status === 400) return null
  if (!result.ok) throw new Error(`Impossible de lire la preuve Supabase (${result.status}).`)
  return {
    body: Buffer.from(await result.arrayBuffer()),
    contentType: result.headers.get('content-type') || 'application/octet-stream',
  }
}

function discardUpload(file) {
  if (file?.path && fs.existsSync(file.path)) fs.unlinkSync(file.path)
}

function todayKey() {
  const dateParts = new Intl.DateTimeFormat('fr-FR', {
    timeZone: 'Indian/Antananarivo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(new Date())
  const parts = Object.fromEntries(dateParts.map(({ type, value }) => [type, value]))
  return `${parts.day}/${parts.month}/${parts.year}`
}

function madagascarHour(date = new Date()) {
  return Number(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Indian/Antananarivo',
    hour: '2-digit',
    hourCycle: 'h23',
  }).format(date))
}

function makeReferralCode(userId, seed) {
  const base = String(seed || '')
    .split('@')[0]
    .normalize('NFD')
    .replace(/[^a-z0-9]/gi, '')
    .slice(0, 5)
    .toUpperCase() || 'SMART'
  return `SC-${base}-${userId}`
}

// Malagasy numbers are stored as 10 local digits (034 12 345 67 -> 0341234567).
function normalizePhone(value) {
  let digits = String(value || '').replace(/\D/g, '')
  if (digits.startsWith('00')) digits = digits.slice(2)
  if (digits.startsWith('261') && digits.length === 12) digits = `0${digits.slice(3)}`
  if (digits.length === 9 && !digits.startsWith('0')) digits = `0${digits}`
  return digits
}

// Matches stored numbers whatever their spacing, also older ones typed as +261...
const STORED_PHONE_DIGITS = `REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(phone, ' ', ''), '-', ''), '.', ''), '+', ''), '(', '')`

function phoneLookupValues(phone) {
  return [phone, `261${phone.slice(1)}`, `00261${phone.slice(1)}`]
}

function signUser(userId) {
  return jwt.sign({ sub: userId }, jwtSecret, { expiresIn: '7d' })
}

function auth(request, response, next) {
  const token = request.cookies?.smart_capital_token
  if (!token) return response.status(401).json({ error: 'Authentification requise.' })
  try {
    request.userId = Number(jwt.verify(token, jwtSecret).sub)
    next()
  } catch {
    response.status(401).json({ error: 'Session invalide ou expirée.' })
  }
}

async function adminOnly(request, response, next) {
  const account = await db.prepare(`SELECT role, must_change_password AS "mustChange" FROM users WHERE id = ?`)
    .get(request.userId)
  if (account?.role !== 'admin') {
    return response.status(403).json({ error: 'Accès réservé aux administrateurs.' })
  }
  if (Number(account.mustChange)) {
    return response.status(403).json({ error: 'Changez votre mot de passe avant d’accéder à l’espace admin.' })
  }
  next()
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  }
}

async function getUser(userId) {
  return db.prepare(`
    SELECT id, name, email, phone, mode, vip_level AS "vipLevel",
           vip_expires_at AS "vipExpiresAt", socials, referral_code AS "referralCode",
           joined_at AS "joinedAt", role, must_change_password AS "mustChangePassword"
    FROM users WHERE id = ?
  `).get(userId)
}

async function getWallet(userId) {
  return db.prepare(`
    SELECT balance, total_earned AS "totalEarned", total_withdrawn AS "totalWithdrawn"
    FROM wallets WHERE user_id = ?
  `).get(userId)
}

async function getTransactions(userId) {
  return db.prepare(`
    SELECT id, type, label, amount, status, date
    FROM transactions WHERE user_id = ? ORDER BY id DESC
  `).all(userId)
}

async function getCampaigns() {
  return db.prepare(`
    SELECT c.id, c.network, c.action, c.url, c.quantity, c.budget,
           c.status, c.progress, c.created_at AS "createdAt", c.user_id AS "createdById"
    FROM campaigns c
    ORDER BY c.id DESC
  `).all()
}

async function getDailyClaims(userId) {
  const rows = await db.prepare(`
    SELECT task_id AS id FROM daily_claims
    WHERE user_id = ? AND claim_date = ?
  `).all(userId, todayKey())
  return rows.map((row) => row.id)
}

async function getBonusClaims(userId) {
  const rows = await db.prepare(`
    SELECT campaign_id AS id FROM campaign_claims WHERE user_id = ?
  `).all(userId)
  return rows.map((row) => String(row.id))
}

async function getSocialVerifications(userId) {
  return db.prepare(`
    SELECT provider, provider_account_id AS "providerAccountId", display_name AS "displayName",
           profile_url AS "profileUrl", verified_at AS "verifiedAt",
           status, verification_code AS "verificationCode"
    FROM social_verifications WHERE user_id = ?
  `).all(userId)
}

async function currentVip(user) {
  if (user.vipLevel > 0 && user.vipExpiresAt && new Date(user.vipExpiresAt) <= new Date()) {
    await db.prepare(`UPDATE users SET vip_level = 0, vip_expires_at = NULL WHERE id = ?`).run(user.id)
    user.vipLevel = 0
  }
  return VIP_LEVELS.find((level) => level.level === user.vipLevel) || VIP_LEVELS[0]
}

async function publicState(userId) {
  const user = await getUser(userId)
  if (!user) return null
  user.socials = JSON.parse(user.socials || '{}')
  user.mustChangePassword = Boolean(Number(user.mustChangePassword))
  const referralCount = await db.prepare(`
    SELECT COUNT(*) AS count FROM users WHERE referred_by = ?
  `).get(userId)
  user.referralCount = Number(referralCount.count)
  const referralEarnings = await db.prepare(`
    SELECT COALESCE(SUM(amount), 0) AS total FROM referral_commissions WHERE referrer_id = ?
  `).get(userId)
  user.referralEarnings = Number(referralEarnings.total)
  const vip = await currentVip(user)
  user.vipLevel = vip.level
  const [socialVerifications, wallet, transactions, campaigns, claimedToday, bonusClaims] =
    await Promise.all([
      getSocialVerifications(userId),
      getWallet(userId),
      getTransactions(userId),
      getCampaigns(),
      getDailyClaims(userId),
      getBonusClaims(userId),
    ])
  return {
    user,
    vip,
    socialVerifications,
    wallet,
    transactions,
    campaigns,
    claimedToday,
    bonusClaims,
  }
}

async function addTransaction(userId, type, label, amount, status = 'Validé') {
  const result = await db.prepare(`
    INSERT INTO transactions (user_id, type, label, amount, status, date)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(userId, type, label, amount, status, new Date().toISOString())
  return Number(result.lastInsertRowid)
}

// First name and last-name initials ("Andry R."): sponsors don't need their referrals' full identity.
function shortName(name) {
  return String(name).trim().split(/\s+/)
    .map((part, index) => (index === 0 ? part : `${part[0]}.`))
    .join(' ')
}

async function runTransaction(work) {
  return db.transaction(work)
}

async function seedDefaultAdmins() {
  for (const admin of DEFAULT_ADMINS) {
    const existing = await db.prepare(`SELECT role FROM users WHERE email = ?`).get(admin.email)
    if (existing) {
      // Never promote an account someone else may have registered with this address.
      if (existing.role !== 'admin') {
        console.warn(`${admin.email} existe déjà sans rôle admin : non modifié.`)
      }
      continue
    }
    await runTransaction(async () => {
      const inserted = await db.prepare(`
        INSERT INTO users (name, email, phone, password_hash, mode, vip_level, vip_expires_at,
                           socials, referral_code, joined_at, role, must_change_password)
        VALUES (?, ?, '', ?, 'worker', 0, NULL, '{}', ?, ?, 'admin', 1)
      `).run(admin.name, admin.email, bcrypt.hashSync(DEFAULT_ADMIN_PASSWORD, 12),
        `pending-${admin.email}`, new Date().toISOString())
      const adminId = Number(inserted.lastInsertRowid)
      await db.prepare(`UPDATE users SET referral_code = ? WHERE id = ?`)
        .run(makeReferralCode(adminId, admin.email), adminId)
      await db.prepare(`
        INSERT INTO wallets (user_id, balance, total_earned, total_withdrawn) VALUES (?, 0, 0, 0)
      `).run(adminId)
    })
    console.log(`Compte admin par défaut créé : ${admin.email}`)
  }
}

app.get('/api/health', async (_request, response) => {
  await db.prepare('SELECT 1').get()
  response.json({ status: 'ok' })
})

app.post('/api/auth/register', async (request, response) => {
  const { name, password, referralCode, pseudo } = request.body
  const phone = normalizePhone(request.body.phone)
  if (!name?.trim() || !pseudo?.trim() || typeof password !== 'string' || password.length < 6) {
    return response.status(400).json({ error: 'Informations d’inscription invalides.' })
  }
  if (!/^0\d{9}$/.test(phone)) {
    return response.status(400).json({ error: 'Numéro de téléphone invalide (10 chiffres, ex. 034 12 345 67).' })
  }
  if (await db.prepare(`SELECT id FROM users WHERE ${STORED_PHONE_DIGITS} IN (?, ?, ?)`)
    .get(...phoneLookupValues(phone))) {
    return response.status(409).json({ error: 'Un compte existe déjà avec ce numéro.' })
  }
  const referrer = referralCode?.trim()
    ? await db.prepare(`SELECT id FROM users WHERE referral_code = ?`).get(referralCode.trim())
    : null
  if (referralCode?.trim() && !referrer) {
    return response.status(400).json({ error: 'Le code d’invitation est invalide.' })
  }
  let userId
  try {
    await runTransaction(async () => {
      const inserted = await db.prepare(`
        INSERT INTO users (name, email, phone, password_hash, mode, vip_level, vip_expires_at,
                           socials, referral_code, referred_by, pseudo, joined_at)
        VALUES (?, NULL, ?, ?, 'worker', 0, NULL, '{}', '', ?, ?, ?)
      `).run(name.trim(), phone, bcrypt.hashSync(password, 12),
        referrer?.id || null, pseudo.trim(), new Date().toISOString())
      userId = Number(inserted.lastInsertRowid)
      await db.prepare(`UPDATE users SET referral_code = ? WHERE id = ?`)
        .run(makeReferralCode(userId, name), userId)
      await db.prepare(`
        INSERT INTO wallets (user_id, balance, total_earned, total_withdrawn)
        VALUES (?, 0, 0, 0)
      `).run(userId)
    })
  } catch (error) {
    if (error.code === '23505' || String(error).includes('UNIQUE')) {
      return response.status(409).json({ error: 'Un compte existe déjà avec ce numéro.' })
    }
    throw error
  }
  response.cookie('smart_capital_token', signUser(userId), cookieOptions())
  response.status(201).json(await publicState(userId))
})

app.post('/api/auth/login', async (request, response) => {
  // Members log in with their phone number, admins with their pseudo or email.
  const identifier = String(request.body.identifier ?? request.body.email ?? '').trim()
  const password = String(request.body.password || '')
  
  // Try as pseudo first (admin accounts: k-admin, o-admin, g-admin)
  let candidates = []
  if (['k-admin', 'o-admin', 'g-admin'].includes(identifier.toLowerCase())) {
    candidates = await db.prepare(`SELECT id, password_hash FROM users WHERE pseudo = ?`).all(identifier.toLowerCase())
  }
  
  // If no pseudo match, try email
  if (candidates.length === 0 && identifier.includes('@')) {
    candidates = await db.prepare(`SELECT id, password_hash FROM users WHERE email = ?`).all(identifier.toLowerCase())
  }
  
  // If no email match, try phone number
  if (candidates.length === 0 && /^0\d{9}$/.test(normalizePhone(identifier))) {
    candidates = await db.prepare(`SELECT id, password_hash FROM users WHERE ${STORED_PHONE_DIGITS} IN (?, ?, ?) ORDER BY id`)
      .all(...phoneLookupValues(identifier))
  }
  
  // Older accounts may share a number: the password tells them apart.
  const found = candidates.find((candidate) => bcrypt.compareSync(password, candidate.password_hash))
  if (!found) {
    return response.status(401).json({ error: 'Identifiant (pseudo, numéro ou e-mail) ou mot de passe incorrect.' })
  }
  response.cookie('smart_capital_token', signUser(found.id), cookieOptions())
  response.json(await publicState(found.id))
})

app.post('/api/auth/logout', auth, (_request, response) => {
  response.clearCookie('smart_capital_token')
  response.status(204).end()
})

app.get('/api/auth/me', auth, async (request, response) => {
  const state = await publicState(request.userId)
  state ? response.json(state) : response.status(404).json({ error: 'Utilisateur introuvable.' })
})

app.post('/api/profile/password', auth, async (request, response) => {
  const currentPassword = String(request.body.currentPassword || '')
  const newPassword = String(request.body.newPassword || '')
  const account = await db.prepare(`SELECT password_hash, role FROM users WHERE id = ?`).get(request.userId)
  if (!account || !bcrypt.compareSync(currentPassword, account.password_hash)) {
    return response.status(401).json({ error: 'Le mot de passe actuel est incorrect.' })
  }
  const minLength = account.role === 'admin' ? 8 : 6
  if (newPassword.length < minLength) {
    return response.status(400).json({
      error: `Le nouveau mot de passe doit contenir au moins ${minLength} caractères.`,
    })
  }
  if (newPassword === currentPassword || newPassword === DEFAULT_ADMIN_PASSWORD) {
    return response.status(400).json({ error: 'Choisissez un mot de passe différent.' })
  }
  await db.prepare(`UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?`)
    .run(bcrypt.hashSync(newPassword, 12), request.userId)
  response.json(await publicState(request.userId))
})

app.patch('/api/profile/mode', auth, async (request, response) => {
  if (!['worker', 'advertiser'].includes(request.body.mode)) {
    return response.status(400).json({ error: 'Mode invalide.' })
  }
  await db.prepare(`UPDATE users SET mode = ? WHERE id = ?`).run(request.body.mode, request.userId)
  response.json(await publicState(request.userId))
})

app.patch('/api/profile/socials/:network', auth, async (request, response) => {
  if (!['youtube', 'facebook', 'tiktok', 'instagram'].includes(request.params.network)) {
    return response.status(400).json({ error: 'Réseau inconnu.' })
  }
  const user = await getUser(request.userId)
  const socials = JSON.parse(user.socials || '{}')
  const handle = request.body.handle?.trim()
  if (handle) socials[request.params.network] = handle.replace(/^@/, '')
  else {
    delete socials[request.params.network]
    await db.prepare(`DELETE FROM social_verifications WHERE user_id = ? AND provider = ?`)
      .run(request.userId, request.params.network)
  }
  await db.prepare(`UPDATE users SET socials = ? WHERE id = ?`).run(JSON.stringify(socials), request.userId)
  response.json(await publicState(request.userId))
})

app.post('/api/social-verifications/start', auth, async (request, response) => {
  const provider = request.body.provider
  const profileUrl = request.body.profileUrl?.trim()
  if (!['youtube', 'facebook', 'instagram'].includes(provider)) {
    return response.status(400).json({ error: 'Réseau inconnu.' })
  }
  if (!/^https?:\/\//i.test(profileUrl || '')) {
    return response.status(400).json({ error: 'Ajoutez le lien complet de votre profil.' })
  }

  const existing = await db.prepare(`
    SELECT user_id FROM social_verifications
    WHERE provider_account_id = ? AND provider = ?
  `).get(profileUrl, provider)
  if (existing && existing.user_id !== request.userId) {
    return response.status(409).json({
      error: 'Ce profil est déjà enregistré pour un autre utilisateur.',
    })
  }

  const code = `SC-${crypto.randomBytes(4).toString('hex').toUpperCase()}`
  await db.prepare(`
    INSERT INTO social_verifications
      (user_id, provider, provider_account_id, display_name, profile_url, verified_at,
       status, verification_code)
    VALUES (?, ?, ?, '', ?, ?, 'pending', ?)
    ON CONFLICT(user_id, provider) DO UPDATE SET
      provider_account_id = excluded.provider_account_id,
      profile_url = excluded.profile_url,
      verified_at = excluded.verified_at,
      status = 'pending',
      verification_code = excluded.verification_code
  `).run(request.userId, provider, profileUrl, profileUrl, new Date().toISOString(), code)

  const user = await getUser(request.userId)
  const socials = JSON.parse(user.socials || '{}')
  socials[provider] = profileUrl
  await db.prepare(`UPDATE users SET socials = ? WHERE id = ?`)
    .run(JSON.stringify(socials), request.userId)
  response.json(await publicState(request.userId))
})

function decodeHtmlEntities(value) {
  return value
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('\\u0026', '&')
    .replaceAll('\\u003c', '<')
    .replaceAll('\\u003e', '>')
}

app.post('/api/social-verifications/check', auth, async (request, response) => {
  const provider = request.body.provider
  if (!['youtube', 'facebook', 'instagram'].includes(provider)) {
    return response.status(400).json({ error: 'Réseau inconnu.' })
  }

  const verification = await db.prepare(`
    SELECT * FROM social_verifications
    WHERE user_id = ? AND provider = ? AND status = 'pending'
  `).get(request.userId, provider)
  if (!verification) {
    return response.status(404).json({ error: 'Aucune vérification en attente.' })
  }

  try {
    const upstream = await fetch(verification.profile_url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; SmartCapitalVerification/1.0)',
        'Accept-Language': 'fr-FR,fr;q=0.9',
      },
      signal: AbortSignal.timeout(15000),
    })
    if (!upstream.ok) {
      return response.status(422).json({
        error: `Impossible de lire publiquement ce profil (${upstream.status}).`,
      })
    }

    const html = decodeHtmlEntities(await upstream.text())
    if (!html.includes(verification.verification_code)) {
      return response.status(422).json({
        error: 'Le code n’est pas encore visible dans la bio publique du profil.',
      })
    }

    await db.prepare(`
      UPDATE social_verifications
      SET status = 'verified', verified_at = ?, display_name = ?
      WHERE user_id = ? AND provider = ?
    `).run(
      new Date().toISOString(),
      verification.profile_url,
      request.userId,
      provider,
    )
    return response.json(await publicState(request.userId))
  } catch (error) {
    if (error.name === 'TimeoutError') {
      return response.status(504).json({ error: 'Le profil n’a pas répondu à temps.' })
    }
    return response.status(422).json({
      error: 'Le profil ne peut pas être vérifié automatiquement.',
    })
  }
})

async function saveSocialVerification(userId, network, account) {
  const existing = await db.prepare(`
    SELECT user_id FROM social_verifications
    WHERE provider_account_id = ? AND provider = ?
  `).get(account.id, network)
  if (existing && existing.user_id !== userId) {
    const error = new Error('Ce compte social est déjà lié à un autre utilisateur.')
    error.code = 'SOCIAL_ALREADY_LINKED'
    throw error
  }

  await db.prepare(`
    INSERT INTO social_verifications
      (user_id, provider, provider_account_id, display_name, profile_url, verified_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id, provider) DO UPDATE SET
      provider_account_id = excluded.provider_account_id,
      display_name = excluded.display_name,
      profile_url = excluded.profile_url,
      verified_at = excluded.verified_at
  `).run(
    userId,
    network,
    account.id,
    account.name || account.username || '',
    account.profileUrl || '',
    new Date().toISOString(),
  )

  const user = await getUser(userId)
  const socials = JSON.parse(user.socials || '{}')
  socials[network] = account.profileUrl || account.username || account.id
  await db.prepare(`UPDATE users SET socials = ? WHERE id = ?`)
    .run(JSON.stringify(socials), userId)
}

app.get('/api/oauth/:provider/start', auth, (request, response) => {
  const provider = request.params.provider
  const state = crypto.randomBytes(24).toString('hex')
  const baseUrl = process.env.BASE_URL || process.env.RENDER_EXTERNAL_URL || `http://localhost:${port}`

  response.cookie(`oauth_state_${provider}`, state, {
    ...cookieOptions(),
    maxAge: 10 * 60 * 1000,
  })

  let authorizationUrl
  if (provider === 'youtube') {
    if (!process.env.GOOGLE_CLIENT_ID) {
      return response.status(503).json({
        error: 'OAuth Google n’est pas configuré. Ajoutez GOOGLE_CLIENT_ID et GOOGLE_CLIENT_SECRET.',
      })
    }
    const params = new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      redirect_uri: `${baseUrl}/api/oauth/youtube/callback`,
      response_type: 'code',
      scope: 'openid email profile https://www.googleapis.com/auth/youtube.readonly',
      access_type: 'offline',
      prompt: 'consent',
      state,
    })
    authorizationUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params}`
  } else if (provider === 'facebook' || provider === 'instagram') {
    if (!process.env.META_APP_ID) {
      return response.status(503).json({
        error: 'OAuth Meta n’est pas configuré. Ajoutez META_APP_ID et META_APP_SECRET.',
      })
    }
    const scopes = provider === 'instagram'
      ? 'instagram_basic,pages_show_list'
      : 'public_profile,email'
    const params = new URLSearchParams({
      client_id: process.env.META_APP_ID,
      redirect_uri: `${baseUrl}/api/oauth/${provider}/callback`,
      response_type: 'code',
      scope: scopes,
      state,
    })
    authorizationUrl = `https://www.facebook.com/v21.0/dialog/oauth?${params}`
  } else {
    return response.status(400).json({ error: 'Fournisseur OAuth inconnu.' })
  }

  response.json({ authorizationUrl })
})

app.get('/api/oauth/youtube/callback', auth, async (request, response, next) => {
  try {
    const state = request.cookies.oauth_state_youtube
    if (!request.query.state || request.query.state !== state) {
      return response.status(400).send('Échec de la vérification OAuth : état invalide.')
    }
    if (!request.query.code) {
      return response.status(400).send(request.query.error_description || 'Autorisation annulée.')
    }

    const baseUrl = process.env.BASE_URL || process.env.RENDER_EXTERNAL_URL || `http://localhost:${port}`
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: String(request.query.code),
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: `${baseUrl}/api/oauth/youtube/callback`,
        grant_type: 'authorization_code',
      }),
    })
    const token = await tokenResponse.json()
    if (!token.access_token) throw new Error('Connexion YouTube refusée par Google.')

    const channelResponse = await fetch(
      'https://www.googleapis.com/youtube/v3/channels?mine=true&part=snippet',
      { headers: { Authorization: `Bearer ${token.access_token}` } },
    )
    const channelData = await channelResponse.json()
    const channel = channelData.items?.[0]
    if (!channel) throw new Error('Aucune chaîne YouTube n’est associée à ce compte Google.')

    await saveSocialVerification(request.userId, 'youtube', {
      id: channel.id,
      name: channel.snippet.title,
      username: channel.snippet.customUrl || channel.snippet.title,
      profileUrl: `https://www.youtube.com/channel/${channel.id}`,
    })
    response.clearCookie(`oauth_state_youtube`)
    const clientUrl = process.env.CLIENT_ORIGIN || 'http://localhost:5173'
    response.redirect(`${clientUrl}/comptes-sociaux?verified=youtube`)
  } catch (error) {
    next(error)
  }
})

async function metaCallback(request, response, next, provider) {
  try {
    const state = request.cookies[`oauth_state_${provider}`]
    if (!request.query.state || request.query.state !== state) {
      return response.status(400).send('Échec de la vérification OAuth : état invalide.')
    }
    if (!request.query.code) {
      return response.status(400).send(request.query.error_description || 'Autorisation annulée.')
    }

    const baseUrl = process.env.BASE_URL || process.env.RENDER_EXTERNAL_URL || `http://localhost:${port}`
    const redirectUri = `${baseUrl}/api/oauth/${provider}/callback`
    const tokenResponse = await fetch(`https://graph.facebook.com/v21.0/oauth/access_token?${new URLSearchParams({
      client_id: process.env.META_APP_ID,
      client_secret: process.env.META_APP_SECRET,
      redirect_uri: redirectUri,
      code: String(request.query.code),
    })}`)
    const token = await tokenResponse.json()
    if (!token.access_token) throw new Error('Connexion Meta refusée.')

    let account
    if (provider === 'facebook') {
      const profileResponse = await fetch(
        `https://graph.facebook.com/v21.0/me?fields=id,name&access_token=${token.access_token}`,
      )
      const profile = await profileResponse.json()
      if (!profile.id) throw new Error('Impossible de lire le profil Facebook.')
      account = {
        id: profile.id,
        name: profile.name,
        username: profile.name,
        profileUrl: `https://www.facebook.com/${profile.id}`,
      }
    } else {
      const pagesResponse = await fetch(
        `https://graph.facebook.com/v21.0/me/accounts?fields=instagram_business_account{id,name,username}&access_token=${token.access_token}`,
      )
      const pages = await pagesResponse.json()
      const instagram = pages.data?.map((page) => page.instagram_business_account).find(Boolean)
      if (!instagram) {
        throw new Error('Aucun compte Instagram professionnel lié à vos Pages Facebook.')
      }
      account = {
        id: instagram.id,
        name: instagram.name || instagram.username,
        username: instagram.username,
        profileUrl: `https://www.instagram.com/${instagram.username}`,
      }
    }

    await saveSocialVerification(request.userId, provider, account)
    response.clearCookie(`oauth_state_${provider}`)
    const clientUrl = process.env.CLIENT_ORIGIN || 'http://localhost:5173'
    response.redirect(`${clientUrl}/comptes-sociaux?verified=${provider}`)
  } catch (error) {
    next(error)
  }
}

app.get('/api/oauth/facebook/callback', auth, (request, response, next) =>
  metaCallback(request, response, next, 'facebook'),
)

app.get('/api/oauth/instagram/callback', auth, (request, response, next) =>
  metaCallback(request, response, next, 'instagram'),
)

const OPERATOR_NAMES = ['MVola', 'Orange Money', 'Airtel Money']

async function getPaymentOperators() {
  const rows = await db.prepare(`
    SELECT o.id, o.name, o.merchant_number AS "merchantNumber", o.account_name AS "accountName",
           o.enabled, o.updated_at AS "updatedAt", u.name AS "updatedBy"
    FROM payment_operators o LEFT JOIN users u ON u.id = o.updated_by
    ORDER BY CASE o.id WHEN 'mvola' THEN 1 WHEN 'orange' THEN 2 ELSE 3 END
  `).all()
  return rows.map((row) => ({ ...row, enabled: Boolean(Number(row.enabled)) }))
}

// Madagascar mobile numbers: 10 digits starting with 03, shown as "034 12 345 67".
function normalizeMerchantNumber(value) {
  const digits = String(value || '').replace(/\D/g, '').replace(/^261/, '0')
  if (!/^03\d{8}$/.test(digits)) return null
  return `${digits.slice(0, 3)} ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`
}

app.get('/api/affiliation', auth, async (request, response) => {
  const referrals = await db.prepare(`
    SELECT u.id, u.name, u.joined_at AS "joinedAt", u.vip_level AS "vipLevel",
           u.vip_expires_at AS "vipExpiresAt",
           COALESCE((SELECT SUM(c.amount) FROM referral_commissions c
                     WHERE c.referrer_id = ? AND c.referred_id = u.id), 0) AS earned
    FROM users u WHERE u.referred_by = ?
    ORDER BY u.id DESC LIMIT 200
  `).all(request.userId, request.userId)
  response.json({
    rate: REFERRAL_COMMISSION_RATE,
    referrals: referrals.map((row) => ({
      id: row.id,
      name: shortName(row.name),
      joinedAt: row.joinedAt,
      vipActive: Boolean(isVipActive(row)),
      vipLevel: Number(row.vipLevel),
      earned: Number(row.earned),
    })),
  })
})

app.get('/api/payment-operators', auth, async (_request, response) => {
  const operators = await getPaymentOperators()
  response.json(operators.map((operator) => ({
    id: operator.id,
    name: operator.name,
    merchantNumber: operator.enabled ? operator.merchantNumber : '',
    accountName: operator.enabled ? operator.accountName : '',
    available: operator.enabled && Boolean(operator.merchantNumber),
  })))
})

app.post('/api/wallet/recharge', auth, async (request, response) => {
  const amount = Number(request.body.amount)
  const operatorName = request.body.operatorName
  const reference = String(request.body.reference || '').trim().toUpperCase()
  if (!OPERATOR_NAMES.includes(operatorName)) {
    return response.status(400).json({ error: 'Opérateur Mobile Money inconnu.' })
  }
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return response.status(400).json({ error: 'Saisissez un montant valide.' })
  }
  if (!/^[A-Z0-9][A-Z0-9.\-_/ ]{3,59}$/.test(reference)) {
    return response.status(400).json({
      error: 'Saisissez la référence de la transaction reçue par SMS (lettres et chiffres).',
    })
  }
  const paymentOperator = await db.prepare(`
    SELECT merchant_number AS "merchantNumber", enabled FROM payment_operators WHERE name = ?
  `).get(operatorName)
  if (!paymentOperator?.merchantNumber || !Number(paymentOperator.enabled)) {
    return response.status(400).json({ error: `La recharge ${operatorName} est momentanément indisponible.` })
  }
  const member = await getUser(request.userId)
  try {
    await runTransaction(async () => {
      const transactionId = await addTransaction(
        request.userId, 'recharge', `Recharge ${operatorName} · ${reference}`, amount, 'En attente',
      )
      await db.prepare(`
        INSERT INTO payment_requests
          (user_id, direction, operator, phone, amount, status, created_at,
           transaction_id, transaction_reference, merchant_number)
        VALUES (?, 'recharge', ?, ?, ?, 'En attente', ?, ?, ?, ?)
      `).run(
        request.userId,
        operatorName,
        member.phone,
        amount,
        new Date().toISOString(),
        transactionId,
        reference,
        paymentOperator.merchantNumber,
      )
    })
  } catch (error) {
    if (error.code === '23505' || String(error).includes('UNIQUE')) {
      return response.status(409).json({
        error: 'Cette référence de transaction a déjà été déclarée.',
      })
    }
    throw error
  }
  response.json(await publicState(request.userId))
})

app.post('/api/wallet/withdraw', auth, async (request, response) => {
  const amount = Number(request.body.amount)
  const operatorName = request.body.operatorName
  const phone = String(request.body.phone || '').trim()
  const password = String(request.body.password || '')
  const account = await db.prepare(`SELECT password_hash FROM users WHERE id = ?`).get(request.userId)
  if (!account || !bcrypt.compareSync(password, account.password_hash)) {
    return response.status(401).json({ error: 'Le mot de passe est incorrect.' })
  }
  const hour = madagascarHour()
  if (hour < WITHDRAW_OPEN_HOUR || hour >= WITHDRAW_CLOSE_HOUR) {
    return response.status(400).json({
      error: `Les retraits sont ouverts de ${WITHDRAW_OPEN_HOUR}h à ${WITHDRAW_CLOSE_HOUR}h (heure de Madagascar).`,
    })
  }
  const wallet = await getWallet(request.userId)
  if (!OPERATOR_NAMES.includes(operatorName) || phone.length < 8) {
    return response.status(400).json({ error: 'Choisissez un opérateur et saisissez un numéro valide.' })
  }
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return response.status(400).json({ error: 'Saisissez un montant valide.' })
  }
  if (amount < WITHDRAW_MIN) {
    return response.status(400).json({ error: `Le retrait minimum est de ${WITHDRAW_MIN.toLocaleString('fr-FR')} Ar.` })
  }
  const fee = Math.round(amount * WITHDRAW_FEE_RATE)
  if (amount > wallet.balance) return response.status(400).json({ error: 'Montant supérieur à votre capital disponible.' })
  await runTransaction(async () => {
    // The balance condition lives in the UPDATE so two simultaneous requests cannot overdraw.
    const debit = await db.prepare(`UPDATE wallets SET balance = balance - ? WHERE user_id = ? AND balance >= ?`)
      .run(amount, request.userId, amount)
    if (debit.changes !== 1) {
      throw Object.assign(new Error('Montant supérieur à votre capital disponible.'), { statusCode: 400 })
    }
    const transactionId = await addTransaction(
      request.userId, 'retrait',
      `Retrait ${operatorName} · ${phone} · ${(amount - fee).toLocaleString('fr-FR')} Ar reçus (frais ${fee.toLocaleString('fr-FR')} Ar)`,
      -amount, 'En attente',
    )
    await db.prepare(`
      INSERT INTO payment_requests
        (user_id, direction, operator, phone, amount, fee, status, created_at, transaction_id)
      VALUES (?, 'retrait', ?, ?, ?, ?, 'En attente', ?, ?)
    `).run(request.userId, operatorName, phone, amount, fee, new Date().toISOString(), transactionId)
  })
  response.json(await publicState(request.userId))
})

app.post('/api/tasks/daily/claim', auth, async (request, response) => {
  const task = TASKS.find((item) => item.id === request.body.taskId)
  if (!task) return response.status(404).json({ error: 'Tâche introuvable.' })
  const state = await publicState(request.userId)
  if (task.minLevel > state.user.vipLevel) {
    return response.status(403).json({ error: 'Votre niveau VIP ne donne pas accès à cette tâche.' })
  }
  if (state.claimedToday.length >= state.vip.tasksPerDay) {
    return response.status(409).json({ error: "Quota de tâches atteint pour aujourd'hui." })
  }
  if (state.claimedToday.includes(task.id)) {
    return response.status(409).json({ error: 'Cette tâche a déjà été effectuée.' })
  }
  try {
    await runTransaction(async () => {
    await db.prepare(`
      INSERT INTO daily_claims (user_id, claim_date, task_id, created_at)
      VALUES (?, ?, ?, ?)
    `).run(request.userId, todayKey(), task.id, new Date().toISOString())
    await db.prepare(`UPDATE wallets SET balance = balance + ?, total_earned = total_earned + ? WHERE user_id = ?`)
      .run(task.reward, task.reward, request.userId)
    await addTransaction(request.userId, 'tache', 'Cadeau quotidien', task.reward, 'Validé')
    })
  } catch (error) {
    if (error.code === '23505' || String(error).includes('UNIQUE')) {
      return response.status(409).json({ error: 'Cette tâche a déjà été effectuée.' })
    }
    throw error
  }
  response.json(await publicState(request.userId))
})

app.post('/api/vip/purchase', auth, async (request, response) => {
  const targetLevel = Number(request.body.level)
  const state = await publicState(request.userId)
  const currentLevel = state.user.vipLevel
  if (targetLevel <= currentLevel) {
    return response.status(409).json({ error: 'Vous avez déjà ce niveau ou un niveau supérieur.' })
  }
  const target = VIP_LEVELS.find((level) => level.level === targetLevel)
  if (!target) return response.status(404).json({ error: 'Niveau VIP inconnu.' })
  if (targetLevel > MAX_AVAILABLE_VIP_LEVEL) {
    return response.status(403).json({ error: 'Ce niveau VIP n’est pas encore disponible.' })
  }
  const current = VIP_LEVELS.find((level) => level.level === currentLevel)
  const refund = currentLevel > 0 ? Math.round(current.price * UPGRADE_REFUND_RATE) : 0
  const cost = target.price - refund
  if (cost > state.wallet.balance) {
    return response.status(400).json({ error: 'Solde insuffisant : rechargez votre capital.' })
  }
  const expires = new Date()
  expires.setDate(expires.getDate() + VIP_DURATION_DAYS)
  await runTransaction(async () => {
    const upgraded = await db.prepare(`
      UPDATE users SET vip_level = ?, vip_expires_at = ? WHERE id = ? AND vip_level = ?
    `).run(targetLevel, expires.toISOString(), request.userId, currentLevel)
    if (upgraded.changes !== 1) {
      throw Object.assign(new Error('Votre niveau VIP a changé, réessayez.'), { statusCode: 409 })
    }
    const debit = await db.prepare(`UPDATE wallets SET balance = balance - ? WHERE user_id = ? AND balance >= ?`)
      .run(cost, request.userId, cost)
    if (debit.changes !== 1) {
      throw Object.assign(new Error('Solde insuffisant : rechargez votre capital.'), { statusCode: 400 })
    }
    await addTransaction(request.userId, 'vip', `Achat ${target.name}`, -target.price, 'Validé')
    if (refund > 0) {
      await addTransaction(request.userId, 'vip', `Remboursement 50 % ${current.name}`, refund, 'Validé')
    }

    // Referral commission: a share of the level price goes to the direct sponsor, on every purchase.
    const member = await db.prepare(`SELECT name, referred_by AS "referrerId" FROM users WHERE id = ?`)
      .get(request.userId)
    const commission = Math.round(target.price * REFERRAL_COMMISSION_RATE)
    if (member?.referrerId && commission > 0) {
      const credited = await db.prepare(`
        UPDATE wallets SET balance = balance + ?, total_earned = total_earned + ? WHERE user_id = ?
      `).run(commission, commission, member.referrerId)
      if (credited.changes === 1) {
        await db.prepare(`
          INSERT INTO referral_commissions
            (referrer_id, referred_id, vip_level, base_amount, amount, created_at)
          VALUES (?, ?, ?, ?, ?, ?)
        `).run(member.referrerId, request.userId, targetLevel, target.price, commission,
          new Date().toISOString())
        await addTransaction(member.referrerId, 'affiliation',
          `Commission ${target.name} · ${shortName(member.name)}`, commission, 'Validé')
      }
    }
  })
  response.json(await publicState(request.userId))
})

app.post('/api/campaigns', auth, async (request, response) => {
  const { network, action, url, quantity } = request.body
  const count = Number(quantity)
  if (!['youtube', 'facebook', 'tiktok', 'instagram'].includes(network)) {
    return response.status(400).json({ error: 'Réseau inconnu.' })
  }
  if (!['Réaction', 'Abonnement', 'Partage', 'Commentaire'].includes(action)) {
    return response.status(400).json({ error: 'Action inconnue.' })
  }
  if (!/^https?:\/\//i.test(url || '') || !Number.isFinite(count) || count < 100) {
    return response.status(400).json({ error: 'Lien ou quantité invalide.' })
  }
  const budget = count * 50
  if (budget > (await getWallet(request.userId)).balance) {
    return response.status(400).json({ error: 'Solde insuffisant : rechargez votre capital.' })
  }
  await runTransaction(async () => {
    await db.prepare(`UPDATE wallets SET balance = balance - ? WHERE user_id = ?`).run(budget, request.userId)
    await db.prepare(`
      INSERT INTO campaigns (user_id, network, action, url, quantity, budget, status, progress, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 'En cours', 0, ?)
    `).run(request.userId, network, action, url.trim(), count, budget, new Date().toISOString())
    await addTransaction(request.userId, 'campagne', `Campagne ${count} réactions`, -budget, 'Validé')
  })
  response.status(201).json(await publicState(request.userId))
})

app.post('/api/campaigns/:campaignId/claim', auth, upload.single('proof'), async (request, response) => {
  const campaignId = Number(request.params.campaignId)
  const campaign = await db.prepare(`
    SELECT c.* FROM campaigns c WHERE c.id = ?
  `).get(campaignId)
  if (!campaign) return response.status(404).json({ error: 'Campagne introuvable.' })
  if (!request.file) return response.status(400).json({ error: 'Ajoutez la capture de la tâche.' })
  if (campaign.user_id === request.userId) {
    discardUpload(request.file)
    return response.status(403).json({ error: 'Vous ne pouvez pas réaliser votre propre campagne.' })
  }
  if (campaign.progress >= campaign.quantity) {
    discardUpload(request.file)
    return response.status(409).json({ error: 'Cette campagne est terminée.' })
  }
  if (await db.prepare(`SELECT 1 FROM campaign_claims WHERE campaign_id = ? AND user_id = ?`)
    .get(campaignId, request.userId)) {
    discardUpload(request.file)
    return response.status(409).json({ error: 'Vous avez déjà réalisé cette tâche.' })
  }
  const reward = Math.max(10, Math.round((campaign.budget / campaign.quantity) * 0.6))
  const proofUrl = await storeProof(request.file)
  try {
    await runTransaction(async () => {
      await db.prepare(`
        INSERT INTO campaign_claims (campaign_id, user_id, proof_url, status, created_at)
        VALUES (?, ?, ?, 'Validé', ?)
      `).run(campaignId, request.userId, proofUrl, new Date().toISOString())
      await db.prepare(`UPDATE wallets SET balance = balance + ?, total_earned = total_earned + ? WHERE user_id = ?`)
        .run(reward, reward, request.userId)
      const nextProgress = Math.min(campaign.quantity, campaign.progress + 1)
      await db.prepare(`UPDATE campaigns SET progress = ?, status = ? WHERE id = ?`)
        .run(nextProgress, nextProgress >= campaign.quantity ? 'Terminée' : 'En cours', campaignId)
      await addTransaction(request.userId, 'bonus', `Tâche bonus ${campaign.network}`, reward, 'Validé')
    })
  } catch (error) {
    try {
      await removeProof(proofUrl)
    } catch (cleanupError) {
      console.error(cleanupError)
    }
    throw error
  }
  response.json(await publicState(request.userId))
})

const PENDING = 'En attente'
const DIRECTIONS = ['recharge', 'retrait']

function httpError(statusCode, message) {
  return Object.assign(new Error(message), { statusCode })
}

app.get('/api/admin/summary', auth, adminOnly, async (_request, response) => {
  const rows = await db.prepare(`
    SELECT direction, COUNT(*) AS count, COALESCE(SUM(amount), 0) AS total
    FROM payment_requests WHERE status = ? GROUP BY direction
  `).all(PENDING)
  const summary = Object.fromEntries(DIRECTIONS.map((direction) => [direction, { count: 0, total: 0 }]))
  for (const row of rows) {
    summary[row.direction] = { count: Number(row.count), total: Number(row.total) }
  }
  response.json(summary)
})

app.get('/api/admin/dashboard', auth, adminOnly, async (_request, response) => {
  const [byStatus, members, balances, recent, commissions] = await Promise.all([
    db.prepare(`
      SELECT direction, status, COUNT(*) AS count, COALESCE(SUM(amount), 0) AS total
      FROM payment_requests GROUP BY direction, status
    `).all(),
    db.prepare(`
      SELECT COUNT(*) AS total,
             COALESCE(SUM(CASE WHEN vip_level > 0 THEN 1 ELSE 0 END), 0) AS vip
      FROM users WHERE role <> 'admin'
    `).get(),
    db.prepare(`SELECT COALESCE(SUM(balance), 0) AS total FROM wallets`).get(),
    db.prepare(`
      SELECT p.id, p.direction, p.operator, p.amount, p.status, p.created_at AS "createdAt",
             u.name AS "userName"
      FROM payment_requests p JOIN users u ON u.id = p.user_id
      ORDER BY p.id DESC LIMIT 8
    `).all(),
    db.prepare(`SELECT COUNT(*) AS count, COALESCE(SUM(amount), 0) AS total FROM referral_commissions`).get(),
  ])
  const totals = {}
  for (const direction of DIRECTIONS) {
    totals[direction] = Object.fromEntries(
      [PENDING, 'Validé', 'Refusé'].map((status) => [status, { count: 0, total: 0 }]),
    )
  }
  for (const row of byStatus) {
    if (totals[row.direction]?.[row.status]) {
      totals[row.direction][row.status] = { count: Number(row.count), total: Number(row.total) }
    }
  }
  response.json({
    totals,
    members: { total: Number(members.total), vip: Number(members.vip) },
    balances: Number(balances.total),
    commissions: { count: Number(commissions.count), total: Number(commissions.total) },
    recent,
  })
})

const USERS_PAGE_SIZE = 25

function isVipActive(row) {
  return Number(row.vipLevel) > 0 && row.vipExpiresAt && new Date(row.vipExpiresAt) > new Date()
}

app.get('/api/admin/users', auth, adminOnly, async (request, response) => {
  const search = String(request.query.search || '').trim().toLowerCase().slice(0, 80)
  const filter = ['vip', 'admin', 'member'].includes(request.query.filter) ? request.query.filter : 'all'
  const page = Math.max(1, Number.parseInt(request.query.page, 10) || 1)

  const conditions = []
  const params = []
  if (search) {
    conditions.push(`(LOWER(u.name) LIKE ? OR LOWER(u.email) LIKE ? OR u.phone LIKE ? OR LOWER(u.referral_code) LIKE ?)`)
    const like = `%${search.replace(/[%_\\]/g, '')}%`
    params.push(like, like, like, like)
  }
  if (filter === 'vip') {
    conditions.push(`u.vip_level > 0 AND u.vip_expires_at > ?`)
    params.push(new Date().toISOString())
  } else if (filter === 'admin') {
    conditions.push(`u.role = 'admin'`)
  } else if (filter === 'member') {
    conditions.push(`u.role <> 'admin'`)
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''

  const [count, rows] = await Promise.all([
    db.prepare(`SELECT COUNT(*) AS total FROM users u ${where}`).get(...params),
    db.prepare(`
      SELECT u.id, u.name, u.email, u.phone, u.role, u.vip_level AS "vipLevel",
             u.vip_expires_at AS "vipExpiresAt", u.joined_at AS "joinedAt",
             u.referral_code AS "referralCode",
             COALESCE(w.balance, 0) AS balance, COALESCE(w.total_earned, 0) AS "totalEarned",
             COALESCE(w.total_withdrawn, 0) AS "totalWithdrawn",
             (SELECT COUNT(*) FROM users r WHERE r.referred_by = u.id) AS referrals
      FROM users u LEFT JOIN wallets w ON w.user_id = u.id
      ${where}
      ORDER BY u.id DESC
      LIMIT ? OFFSET ?
    `).all(...params, USERS_PAGE_SIZE, (page - 1) * USERS_PAGE_SIZE),
  ])

  response.json({
    total: Number(count.total),
    page,
    pageSize: USERS_PAGE_SIZE,
    users: rows.map((row) => ({
      ...row,
      balance: Number(row.balance),
      totalEarned: Number(row.totalEarned),
      totalWithdrawn: Number(row.totalWithdrawn),
      referrals: Number(row.referrals),
      vipActive: Boolean(isVipActive(row)),
    })),
  })
})

app.get('/api/admin/users/:id', auth, adminOnly, async (request, response) => {
  const userId = Number(request.params.id)
  const user = await db.prepare(`
    SELECT u.id, u.name, u.email, u.phone, u.role, u.vip_level AS "vipLevel",
           u.vip_expires_at AS "vipExpiresAt", u.joined_at AS "joinedAt",
           u.referral_code AS "referralCode", r.name AS "referredBy", r.email AS "referredByEmail", r.phone AS "referredByPhone",
           COALESCE(w.balance, 0) AS balance, COALESCE(w.total_earned, 0) AS "totalEarned",
           COALESCE(w.total_withdrawn, 0) AS "totalWithdrawn"
    FROM users u
    LEFT JOIN wallets w ON w.user_id = u.id
    LEFT JOIN users r ON r.id = u.referred_by
    WHERE u.id = ?
  `).get(userId)
  if (!user) throw httpError(404, 'Utilisateur introuvable.')

  const [transactions, requests, referrals] = await Promise.all([
    db.prepare(`
      SELECT id, type, label, amount, status, date
      FROM transactions WHERE user_id = ? ORDER BY id DESC LIMIT 50
    `).all(userId),
    db.prepare(`
      SELECT id, direction, operator, phone, amount, status, created_at AS "createdAt",
             transaction_reference AS "transactionReference", payout_reference AS "payoutReference"
      FROM payment_requests WHERE user_id = ? ORDER BY id DESC LIMIT 50
    `).all(userId),
    db.prepare(`
      SELECT id, name, email, phone, joined_at AS "joinedAt"
      FROM users WHERE referred_by = ? ORDER BY id DESC LIMIT 50
    `).all(userId),
  ])

  response.json({
    user: {
      ...user,
      balance: Number(user.balance),
      totalEarned: Number(user.totalEarned),
      totalWithdrawn: Number(user.totalWithdrawn),
      vipActive: Boolean(isVipActive(user)),
    },
    transactions,
    requests,
    referrals,
  })
})

// Deletes a member and everything that belongs to them. Admin accounts and members with a
// pending top-up or withdrawal cannot be deleted: the request has to be decided first.
app.delete('/api/admin/users/:id', auth, adminOnly, async (request, response) => {
  const userId = Number(request.params.id)
  if (!Number.isSafeInteger(userId)) throw httpError(400, 'Utilisateur invalide.')
  if (userId === request.userId) throw httpError(403, 'Vous ne pouvez pas supprimer votre propre compte.')
  const target = await db.prepare(`SELECT id, name, role FROM users WHERE id = ?`).get(userId)
  if (!target) throw httpError(404, 'Utilisateur introuvable.')
  if (target.role === 'admin') throw httpError(403, 'Un compte administrateur ne peut pas être supprimé.')

  const proofs = []
  await runTransaction(async () => {
    const pending = await db.prepare(`
      SELECT COUNT(*) AS count FROM payment_requests WHERE user_id = ? AND status = ?
    `).get(userId, PENDING)
    if (Number(pending.count) > 0) {
      throw httpError(409, 'Ce membre a une recharge ou un retrait en attente : traitez-la avant de le supprimer.')
    }

    const files = await db.prepare(`
      SELECT proof_path AS "path" FROM payment_requests WHERE user_id = ? AND proof_path IS NOT NULL
      UNION ALL
      SELECT proof_url AS "path" FROM campaign_claims
      WHERE proof_url IS NOT NULL
        AND (user_id = ? OR campaign_id IN (SELECT id FROM campaigns WHERE user_id = ?))
    `).all(userId, userId, userId)
    proofs.push(...files.map((file) => file.path))

    // Links from other accounts are cut, not deleted.
    await db.prepare(`UPDATE users SET referred_by = NULL WHERE referred_by = ?`).run(userId)
    await db.prepare(`UPDATE payment_requests SET decided_by = NULL WHERE decided_by = ?`).run(userId)
    await db.prepare(`UPDATE payment_operators SET updated_by = NULL WHERE updated_by = ?`).run(userId)

    await db.prepare(`DELETE FROM referral_commissions WHERE referrer_id = ? OR referred_id = ?`).run(userId, userId)
    await db.prepare(`
      DELETE FROM campaign_claims
      WHERE user_id = ? OR campaign_id IN (SELECT id FROM campaigns WHERE user_id = ?)
    `).run(userId, userId)
    await db.prepare(`DELETE FROM campaigns WHERE user_id = ?`).run(userId)
    await db.prepare(`DELETE FROM daily_claims WHERE user_id = ?`).run(userId)
    await db.prepare(`DELETE FROM social_verifications WHERE user_id = ?`).run(userId)
    await db.prepare(`DELETE FROM payment_requests WHERE user_id = ?`).run(userId)
    await db.prepare(`DELETE FROM transactions WHERE user_id = ?`).run(userId)
    await db.prepare(`DELETE FROM wallets WHERE user_id = ?`).run(userId)
    await db.prepare(`DELETE FROM users WHERE id = ?`).run(userId)
  })

  // Proof files go after the commit; a file that cannot be removed does not undo the deletion.
  for (const proof of proofs) {
    if (!proof || /^https?:/i.test(proof)) continue
    await removeProof(proof).catch((error) => console.warn('Preuve non supprimée :', error.message))
  }
  response.json({ ok: true, name: target.name })
})

app.get('/api/admin/payment-operators', auth, adminOnly, async (_request, response) => {
  response.json(await getPaymentOperators())
})

app.put('/api/admin/payment-operators/:id', auth, adminOnly, async (request, response) => {
  const enabled = request.body.enabled !== false
  const rawNumber = String(request.body.merchantNumber || '').trim()
  const merchantNumber = rawNumber ? normalizeMerchantNumber(rawNumber) : ''
  if (merchantNumber === null) {
    throw httpError(400, 'Numéro invalide : 10 chiffres commençant par 03 (ex. 034 12 345 67).')
  }
  if (enabled && !merchantNumber) {
    throw httpError(400, 'Saisissez le numéro marchand ou désactivez cet opérateur.')
  }
  const accountName = String(request.body.accountName || '').trim().slice(0, 80)
  const updated = await db.prepare(`
    UPDATE payment_operators
    SET merchant_number = ?, account_name = ?, enabled = ?, updated_at = ?, updated_by = ?
    WHERE id = ?
  `).run(merchantNumber, accountName, enabled ? 1 : 0, new Date().toISOString(), request.userId,
    request.params.id)
  if (updated.changes !== 1) throw httpError(404, 'Opérateur introuvable.')
  response.json(await getPaymentOperators())
})

app.get('/api/admin/payment-requests', auth, adminOnly, async (request, response) => {
  const direction = DIRECTIONS.includes(request.query.direction) ? request.query.direction : 'recharge'
  const pending = request.query.status !== 'processed'
  const rows = await db.prepare(`
    SELECT p.id, p.direction, p.operator, p.phone, p.amount, p.fee, p.status,
           p.created_at AS "createdAt", p.processed_at AS "processedAt",
           p.decision_note AS "decisionNote", p.payout_reference AS "payoutReference",
           p.proof_path IS NOT NULL AS "hasProof",
           p.transaction_reference AS "transactionReference",
           p.merchant_number AS "merchantNumber",
           u.id AS "userId", u.name AS "userName", u.email AS "userEmail", u.phone AS "userPhone",
           d.name AS "decidedBy"
    FROM payment_requests p
    JOIN users u ON u.id = p.user_id
    LEFT JOIN users d ON d.id = p.decided_by
    WHERE p.direction = ? AND ${pending ? 'p.status = ?' : 'p.status <> ?'}
    ORDER BY p.id ${pending ? 'ASC' : 'DESC'}
    LIMIT 200
  `).all(direction, PENDING)
  response.json(rows.map((row) => ({ ...row, hasProof: Boolean(row.hasProof) })))
})

app.get('/api/admin/payment-requests/:id/proof', auth, adminOnly, async (request, response) => {
  const found = await db.prepare(`SELECT proof_path AS "proofPath" FROM payment_requests WHERE id = ?`)
    .get(Number(request.params.id))
  const proof = found?.proofPath ? await readProof(found.proofPath) : null
  if (!proof) return response.status(404).json({ error: 'Preuve introuvable.' })
  response.set('Cache-Control', 'private, no-store')
  response.type(proof.contentType).send(proof.body)
})

app.post('/api/admin/payment-requests/:id/decision', auth, adminOnly, async (request, response) => {
  const requestId = Number(request.params.id)
  const approve = request.body.decision === 'approve'
  if (!approve && request.body.decision !== 'reject') {
    throw httpError(400, 'Décision invalide.')
  }
  const note = String(request.body.note || '').trim().slice(0, 500)
  const payoutReference = String(request.body.payoutReference || '').trim().slice(0, 120)

  const found = await db.prepare(`SELECT user_id AS "userId", direction FROM payment_requests WHERE id = ?`)
    .get(requestId)
  if (!found) throw httpError(404, 'Demande introuvable.')
  if (found.userId === request.userId) {
    throw httpError(403, 'Un administrateur ne peut pas traiter sa propre demande.')
  }
  if (!approve && !note) throw httpError(400, 'Indiquez le motif du refus.')
  if (approve && found.direction === 'retrait' && !payoutReference) {
    throw httpError(400, 'Indiquez la référence du transfert envoyé au membre.')
  }

  await runTransaction(async () => {
    // Only one decision can win: the status condition makes a second click a no-op.
    const claimed = await db.prepare(`
      UPDATE payment_requests
      SET status = ?, processed_at = ?, decided_by = ?, decision_note = ?, payout_reference = ?
      WHERE id = ? AND status = ?
    `).run(
      approve ? 'Validé' : 'Refusé',
      new Date().toISOString(),
      request.userId,
      note || null,
      payoutReference || null,
      requestId,
      PENDING,
    )
    if (claimed.changes !== 1) throw httpError(409, 'Cette demande a déjà été traitée.')

    const payment = await db.prepare(`
      SELECT user_id AS "userId", direction, amount, transaction_id AS "transactionId"
      FROM payment_requests WHERE id = ?
    `).get(requestId)

    let walletUpdate = null
    if (payment.direction === 'recharge' && approve) {
      walletUpdate = `UPDATE wallets SET balance = balance + ? WHERE user_id = ?`
    } else if (payment.direction === 'retrait' && approve) {
      walletUpdate = `UPDATE wallets SET total_withdrawn = total_withdrawn + ? WHERE user_id = ?`
    } else if (payment.direction === 'retrait') {
      // Refused withdrawal: the amount was debited at request time, give it back.
      walletUpdate = `UPDATE wallets SET balance = balance + ? WHERE user_id = ?`
    }
    if (walletUpdate) {
      const updated = await db.prepare(walletUpdate).run(payment.amount, payment.userId)
      if (updated.changes !== 1) throw httpError(409, 'Portefeuille du membre introuvable.')
    }

    if (payment.transactionId) {
      await db.prepare(`UPDATE transactions SET status = ? WHERE id = ?`)
        .run(approve ? 'Validé' : 'Refusé', payment.transactionId)
    }
  })
  response.json({ ok: true })
})

app.use((error, _request, response, _next) => {
  const status = error.statusCode || error.status || (error instanceof multer.MulterError ? 400 : 500)
  if (status >= 500) console.error(error)
  response.status(status).json({
    error: status >= 500 ? 'Erreur interne du serveur.' : error.message || 'Erreur API.',
  })
})

await ensureSchema()
await db.prepare('SELECT 1 FROM users LIMIT 0').all()
await seedDefaultAdmins()

app.listen(port, () => {
  console.log(`Smart Capital API listening on port ${port}`)
})
