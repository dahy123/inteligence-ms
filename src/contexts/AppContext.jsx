import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { SEED_CAMPAIGNS } from '../data/campaigns'
import { TASKS } from '../data/tasks'
import { UPGRADE_REFUND_RATE, VIP_DURATION_DAYS, VIP_LEVELS } from '../data/vipLevels'
import { getBonusReward } from '../lib/bonus'

const STORAGE_KEY = 'smart-capital-state'
export const WITHDRAW_MIN = 10000

const AppContext = createContext(null)

function todayKey() {
  return new Date().toLocaleDateString('fr-FR')
}

function makeId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function buildInitialState() {
  // Démonstration : les comptes sont stockés en clair dans le navigateur.
  // À remplacer par une vraie authentification côté serveur.
  return {
    users: [
      {
        name: 'Rina Démo',
        email: 'demo@smartcapital.mg',
        phone: '034 12 345 67',
        password: 'demo123',
        mode: 'worker',
        vipLevel: 0,
        vipExpiresAt: null,
        socials: {},
        joinedAt: '2026-11-01',
      },
    ],
    sessionEmail: null,
    wallet: { balance: 50000, totalEarned: 0, totalWithdrawn: 0 },
    transactions: [],
    claimedToday: [],
    claimDate: todayKey(),
    campaigns: SEED_CAMPAIGNS.map((campaign) => ({ ...campaign })),
    bonusClaims: [],
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return buildInitialState()
    const saved = JSON.parse(raw)
    const state = { ...buildInitialState(), ...saved }
    if (state.claimDate !== todayKey()) {
      state.claimedToday = []
      state.claimDate = todayKey()
    }
    // Ajoute les campagnes d'exemple aux états enregistrés avant leur création.
    const missingSeeds = SEED_CAMPAIGNS.filter(
      (seed) => !state.campaigns.some((campaign) => campaign.id === seed.id),
    )
    if (missingSeeds.length > 0) {
      state.campaigns = [...state.campaigns, ...missingSeeds]
    }
    return state
  } catch {
    return buildInitialState()
  }
}

function buildReferralCode(user) {
  if (!user) return ''
  const base = user.email
    .split('@')[0]
    .replace(/[^a-z0-9]/gi, '')
    .slice(0, 5)
    .toUpperCase()
  return `SC-${base}`
}

export function AppProvider({ children }) {
  const [state, setState] = useState(loadState)
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])

  useEffect(() => {
    return () => clearTimeout(toastTimer.current)
  }, [])

  const user = state.users.find((item) => item.email === state.sessionEmail) || null
  const vip = VIP_LEVELS.find((level) => level.level === (user?.vipLevel || 0))
  const tasksPerDay = vip.tasksPerDay
  const remainingToday = Math.max(0, tasksPerDay - state.claimedToday.length)
  const availableTasks = TASKS.filter((task) => task.minLevel <= (user?.vipLevel || 0))
  const referralCode = buildReferralCode(user)

  function showToast(message, tone = 'success') {
    clearTimeout(toastTimer.current)
    setToast({ message, tone, id: Date.now() })
    toastTimer.current = setTimeout(() => setToast(null), 2600)
  }

  function updateUser(patch) {
    setState((prev) => ({
      ...prev,
      users: prev.users.map((item) =>
        item.email === prev.sessionEmail ? { ...item, ...patch } : item,
      ),
    }))
  }

  function register({ name, email, phone, password }) {
    const cleanEmail = email.trim().toLowerCase()
    if (state.users.some((item) => item.email === cleanEmail)) {
      return { ok: false, error: 'Un compte existe déjà avec cet e-mail.' }
    }
    const newUser = {
      name: name.trim(),
      email: cleanEmail,
      phone: phone.trim(),
      password,
      mode: 'worker',
      vipLevel: 0,
      vipExpiresAt: null,
      socials: {},
      joinedAt: new Date().toISOString(),
    }
    setState((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
      sessionEmail: cleanEmail,
      wallet: { balance: 0, totalEarned: 0, totalWithdrawn: 0 },
      transactions: [],
      claimedToday: [],
      claimDate: todayKey(),
      campaigns: [],
    }))
    return { ok: true }
  }

  function login(email, password) {
    const cleanEmail = email.trim().toLowerCase()
    const found = state.users.find(
      (item) => item.email === cleanEmail && item.password === password,
    )
    if (!found) {
      return { ok: false, error: 'E-mail ou mot de passe incorrect.' }
    }
    setState((prev) => ({ ...prev, sessionEmail: cleanEmail }))
    return { ok: true }
  }

  function logout() {
    setState((prev) => ({ ...prev, sessionEmail: null }))
  }

  function setMode(mode) {
    updateUser({ mode })
  }

  function recharge(amount, operatorName = 'Mobile Money') {
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: 'Saisissez un montant valide.' }
    }
    setState((prev) => ({
      ...prev,
      wallet: { ...prev.wallet, balance: prev.wallet.balance + amount },
      transactions: [
        {
          id: makeId(),
          type: 'recharge',
          label: `Recharge ${operatorName}`,
          amount,
          status: 'Validé',
          date: new Date().toISOString(),
        },
        ...prev.transactions,
      ],
    }))
    return { ok: true }
  }

  function withdraw(amount) {
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: 'Saisissez un montant valide.' }
    }
    if (amount < WITHDRAW_MIN) {
      return { ok: false, error: 'Le retrait minimum est de 10 000 Ar.' }
    }
    if (amount > state.wallet.balance) {
      return { ok: false, error: 'Montant supérieur à votre capital disponible.' }
    }
    setState((prev) => ({
      ...prev,
      wallet: {
        ...prev.wallet,
        balance: prev.wallet.balance - amount,
        totalWithdrawn: prev.wallet.totalWithdrawn + amount,
      },
      transactions: [
        {
          id: makeId(),
          type: 'retrait',
          label: 'Demande de retrait',
          amount: -amount,
          status: 'En attente',
          date: new Date().toISOString(),
        },
        ...prev.transactions,
      ],
    }))
    return { ok: true }
  }

  function claimTask(task) {
    if (remainingToday === 0) {
      return { ok: false, error: "Quota de tâches atteint pour aujourd'hui." }
    }
    if (state.claimedToday.includes(task.id)) {
      return { ok: false, error: 'Cette tâche a déjà été effectuée.' }
    }
    setState((prev) => ({
      ...prev,
      claimedToday: [...prev.claimedToday, task.id],
      wallet: {
        ...prev.wallet,
        balance: prev.wallet.balance + task.reward,
        totalEarned: prev.wallet.totalEarned + task.reward,
      },
      transactions: [
        {
          id: makeId(),
          type: 'tache',
          label: task.action,
          amount: task.reward,
          status: 'Validé',
          date: new Date().toISOString(),
        },
        ...prev.transactions,
      ],
    }))
    return { ok: true }
  }

  function buyVip(targetLevel) {
    const currentLevel = user?.vipLevel || 0
    if (targetLevel <= currentLevel) {
      return { ok: false, error: 'Vous avez déjà ce niveau ou un niveau supérieur.' }
    }
    const target = VIP_LEVELS.find((level) => level.level === targetLevel)
    const current = VIP_LEVELS.find((level) => level.level === currentLevel)
    if (!target) {
      return { ok: false, error: 'Niveau VIP inconnu.' }
    }
    const refund = currentLevel > 0 ? Math.round(current.price * UPGRADE_REFUND_RATE) : 0
    const cost = target.price - refund
    if (cost > state.wallet.balance) {
      return { ok: false, error: 'Solde insuffisant : rechargez votre capital.' }
    }

    const now = new Date()
    const expires = new Date(now)
    expires.setDate(expires.getDate() + VIP_DURATION_DAYS)

    const purchaseEntry = {
      id: makeId(),
      type: 'vip',
      label: `Achat ${target.name}`,
      amount: -target.price,
      status: 'Validé',
      date: now.toISOString(),
    }
    const refundEntry =
      refund > 0
        ? {
            id: makeId(),
            type: 'vip',
            label: `Remboursement 50 % ${current.name}`,
            amount: refund,
            status: 'Validé',
            date: now.toISOString(),
          }
        : null

    setState((prev) => ({
      ...prev,
      users: prev.users.map((item) =>
        item.email === prev.sessionEmail
          ? { ...item, vipLevel: targetLevel, vipExpiresAt: expires.toISOString() }
          : item,
      ),
      wallet: { ...prev.wallet, balance: prev.wallet.balance - cost },
      transactions: [
        purchaseEntry,
        ...(refundEntry ? [refundEntry] : []),
        ...prev.transactions,
      ],
    }))
    return { ok: true, cost, refund }
  }

  function createCampaign(campaign) {
    if (campaign.budget > state.wallet.balance) {
      return { ok: false, error: 'Solde insuffisant : rechargez votre capital.' }
    }
    setState((prev) => ({
      ...prev,
      wallet: { ...prev.wallet, balance: prev.wallet.balance - campaign.budget },
      campaigns: [
        {
          ...campaign,
          id: makeId(),
          status: 'En cours',
          progress: 0,
          createdAt: new Date().toISOString(),
          createdBy: user?.email || '',
        },
        ...prev.campaigns,
      ],
      transactions: [
        {
          id: makeId(),
          type: 'campagne',
          label: `Campagne ${campaign.quantity} réactions`,
          amount: -campaign.budget,
          status: 'Validé',
          date: new Date().toISOString(),
        },
        ...prev.transactions,
      ],
    }))
    return { ok: true }
  }

  function completeBonusTask(campaign) {
    if (!campaign) {
      return { ok: false, error: 'Campagne introuvable.' }
    }
    if (state.bonusClaims.includes(campaign.id)) {
      return { ok: false, error: 'Vous avez déjà réalisé cette tâche.' }
    }
    if (campaign.progress >= campaign.quantity) {
      return { ok: false, error: 'Cette campagne est terminée.' }
    }

    const reward = getBonusReward(campaign)
    setState((prev) => ({
      ...prev,
      bonusClaims: [...prev.bonusClaims, campaign.id],
      wallet: {
        ...prev.wallet,
        balance: prev.wallet.balance + reward,
        totalEarned: prev.wallet.totalEarned + reward,
      },
      campaigns: prev.campaigns.map((item) =>
        item.id === campaign.id
          ? {
              ...item,
              progress: Math.min(item.quantity, item.progress + 1),
              status: item.progress + 1 >= item.quantity ? 'Terminée' : 'En cours',
            }
          : item,
      ),
      transactions: [
        {
          id: makeId(),
          type: 'bonus',
          label: `Tâche bonus ${campaign.network}`,
          amount: reward,
          status: 'Validé',
          date: new Date().toISOString(),
        },
        ...prev.transactions,
      ],
    }))
    return { ok: true, reward }
  }

  function linkSocial(network, handle) {
    if (!user) return
    updateUser({ socials: { ...user.socials, [network]: handle } })
  }

  function unlinkSocial(network) {
    if (!user) return
    const nextSocials = { ...user.socials }
    delete nextSocials[network]
    updateUser({ socials: nextSocials })
  }

  const value = {
    state,
    user,
    vip,
    wallet: state.wallet,
    transactions: state.transactions,
    campaigns: state.campaigns,
    bonusClaims: state.bonusClaims,
    claimedToday: state.claimedToday,
    tasksPerDay,
    remainingToday,
    availableTasks,
    referralCode,
    register,
    login,
    logout,
    setMode,
    recharge,
    withdraw,
    claimTask,
    buyVip,
    createCampaign,
    completeBonusTask,
    linkSocial,
    unlinkSocial,
    showToast,
  }

  return (
    <AppContext.Provider value={value}>
      {children}
      {toast && (
        <div
          key={toast.id}
          role="status"
          className={`fixed bottom-5 left-1/2 z-[60] w-[min(90vw,26rem)] -translate-x-1/2 rounded-xl px-4 py-3 text-center text-sm font-semibold shadow-xl animate-rise ${
            toast.tone === 'error'
              ? 'bg-rose-600 text-white'
              : 'bg-money text-ink-950'
          }`}
        >
          {toast.message}
        </div>
      )}
    </AppContext.Provider>
  )
}

export function useApp() {
  const context = useContext(AppContext)
  if (!context) {
    throw new Error('useApp doit être utilisé dans AppProvider.')
  }
  return context
}
