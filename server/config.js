// Comptes admin créés au démarrage s'ils n'existent pas. Le mot de passe initial doit être
// changé à la première connexion avant tout accès à l'espace admin.
export const DEFAULT_ADMINS = [
  { name: 'K Admin', email: 'k-admin@gmail.com' },
  { name: 'S Admin', email: 's-admin@gmail.com' },
  { name: 'O Admin', email: 'o-admin@gmail.com' },
]
export const DEFAULT_ADMIN_PASSWORD = '123456'

export const VIP_DURATION_DAYS = 365
// Retraits : minimum, frais retenus sur le montant demandé, guichet horaire (heure de
// Madagascar, de WITHDRAW_OPEN_HOUR inclus à WITHDRAW_CLOSE_HOUR exclu) et délai de traitement.
export const WITHDRAW_MIN = 5000
export const WITHDRAW_FEE_RATE = 0.1
export const WITHDRAW_OPEN_HOUR = 9
export const WITHDRAW_CLOSE_HOUR = 14
export const WITHDRAW_PROCESSING_HOURS = 72
export const UPGRADE_REFUND_RATE = 0.5
// Part du prix du niveau VIP versée au parrain direct à chaque achat VIP du filleul.
export const REFERRAL_COMMISSION_RATE = 0.1
export const MAX_AVAILABLE_VIP_LEVEL = 4

export const VIP_LEVELS = [
  { level: 0, name: 'Gratuit', price: 0, tasksPerDay: 3 },
  { level: 1, name: 'V1', price: 30000, tasksPerDay: 3 },
  { level: 2, name: 'V2', price: 60000, tasksPerDay: 3 },
  { level: 3, name: 'V3', price: 180000, tasksPerDay: 3 },
  { level: 4, name: 'V4', price: 540000, tasksPerDay: 3 },
  { level: 5, name: 'V5', price: 1620000, tasksPerDay: 3 },
  { level: 6, name: 'V6', price: 4860000, tasksPerDay: 3 },
]
