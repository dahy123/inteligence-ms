import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { TASKS } from '../data/tasks'
import { VIP_LEVELS } from '../data/vipLevels'
import { apiUrl } from '../lib/apiUrl'

export { WITHDRAW_MIN } from '../lib/withdrawRules'

const AppContext = createContext(null)

export function AppProvider({ children }) {
  const [state, setState] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [apiLoading, setApiLoading] = useState(false)
  const [toast, setToast] = useState(null)
  const toastTimer = useRef(null)

  useEffect(() => {
    fetch(apiUrl('/api/auth/me'), { credentials: 'include' })
      .then(async (response) => (response.ok ? response.json() : null))
      .then((nextState) => setState(nextState))
      .catch(() => setState(null))
      .finally(() => setAuthLoading(false))
    return () => clearTimeout(toastTimer.current)
  }, [])

  const user = state?.user || null
  const vip = state?.vip || VIP_LEVELS[0]
  const wallet = state?.wallet || { balance: 0, totalEarned: 0, totalWithdrawn: 0 }
  const transactions = state?.transactions || []
  const campaigns = state?.campaigns || []
  const bonusClaims = (state?.bonusClaims || []).map(String)
  const claimedToday = state?.claimedToday || []
  const tasksPerDay = vip.tasksPerDay
  const remainingToday = Math.max(0, tasksPerDay - claimedToday.length)
  const availableTasks = TASKS.filter((task) => task.minLevel <= (user?.vipLevel || 0))
  const referralCode = user?.referralCode || ''

  function showToast(message, tone = 'success') {
    clearTimeout(toastTimer.current)
    setToast({ message, tone, id: Date.now() })
    toastTimer.current = setTimeout(() => setToast(null), 2600)
  }

  async function apiRequest(path, options = {}) {
    setApiLoading(true)
    try {
      const response = await fetch(apiUrl(path), {
        credentials: 'include',
        ...options,
        headers: {
          ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
          ...options.headers,
        },
      })
      const data = response.status === 204 ? null : await response.json().catch(() => null)
      if (!response.ok) throw new Error(data?.error || 'Une erreur est survenue.')
      return data
    } finally {
      setApiLoading(false)
    }
  }

  async function register({ name, phone, password, pseudo, referralCode: referredBy }) {
    try {
      const nextState = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, phone, password, pseudo, referralCode: referredBy }),
      })
      setState(nextState)
      return { ok: true }
    } catch (error) {
      return { ok: false, error: error.message }
    }
  }

  async function login(identifier, password) {
    try {
      const nextState = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ identifier, password }),
      })
      setState(nextState)
      return { ok: true, user: nextState.user }
    } catch (error) {
      return { ok: false, error: error.message }
    }
  }

  async function logout() {
    await apiRequest('/api/auth/logout', { method: 'POST' })
    setState(null)
  }

  async function changePassword(currentPassword, newPassword) {
    try {
      const nextState = await apiRequest('/api/profile/password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      })
      setState(nextState)
      return { ok: true }
    } catch (error) {
      return { ok: false, error: error.message }
    }
  }

  async function setMode(mode) {
    const nextState = await apiRequest('/api/profile/mode', {
      method: 'PATCH',
      body: JSON.stringify({ mode }),
    })
    setState(nextState)
  }

  async function recharge(amount, operatorName, reference) {
    try {
      const nextState = await apiRequest('/api/wallet/recharge', {
        method: 'POST',
        body: JSON.stringify({ amount, operatorName, reference }),
      })
      setState(nextState)
      return { ok: true }
    } catch (error) {
      return { ok: false, error: error.message }
    }
  }

  async function withdraw(amount, operatorName, phone, password) {
    try {
      const nextState = await apiRequest('/api/wallet/withdraw', {
        method: 'POST',
        body: JSON.stringify({ amount, operatorName, phone, password }),
      })
      setState(nextState)
      return { ok: true }
    } catch (error) {
      return { ok: false, error: error.message }
    }
  }

  async function claimTask(task) {
    try {
      const nextState = await apiRequest('/api/tasks/daily/claim', {
        method: 'POST',
        body: JSON.stringify({ taskId: task.id }),
      })
      setState(nextState)
      return { ok: true }
    } catch (error) {
      return { ok: false, error: error.message }
    }
  }

  async function buyVip(targetLevel) {
    try {
      const nextState = await apiRequest('/api/vip/purchase', {
        method: 'POST',
        body: JSON.stringify({ level: targetLevel }),
      })
      setState(nextState)
      return { ok: true }
    } catch (error) {
      return { ok: false, error: error.message }
    }
  }

  async function createCampaign(campaign) {
    try {
      const nextState = await apiRequest('/api/campaigns', {
        method: 'POST',
        body: JSON.stringify(campaign),
      })
      setState(nextState)
      return { ok: true }
    } catch (error) {
      return { ok: false, error: error.message }
    }
  }

  async function completeBonusTask(campaign, proofFile) {
    try {
      const formData = new FormData()
      if (proofFile) formData.append('proof', proofFile)
      const nextState = await apiRequest(`/api/campaigns/${campaign.id}/claim`, {
        method: 'POST',
        body: formData,
      })
      setState(nextState)
      const reward = Math.max(10, Math.round((campaign.budget / campaign.quantity) * 0.6))
      return { ok: true, reward }
    } catch (error) {
      return { ok: false, error: error.message }
    }
  }

  async function linkSocial(network, handle) {
    const nextState = await apiRequest(`/api/profile/socials/${network}`, {
      method: 'PATCH',
      body: JSON.stringify({ handle }),
    })
    setState(nextState)
  }

  async function unlinkSocial(network) {
    const nextState = await apiRequest(`/api/profile/socials/${network}`, {
      method: 'PATCH',
      body: JSON.stringify({ handle: '' }),
    })
    setState(nextState)
  }

  const value = {
    state,
    authLoading,
    apiLoading,
    user,
    vip,
    wallet,
    transactions,
    campaigns,
    bonusClaims,
    claimedToday,
    tasksPerDay,
    remainingToday,
    availableTasks,
    referralCode,
    register,
    login,
    logout,
    setMode,
    changePassword,
    recharge,
    withdraw,
    claimTask,
    buyVip,
    createCampaign,
    completeBonusTask,
    linkSocial,
    unlinkSocial,
    showToast,
    apiRequest,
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
  if (!context) throw new Error('useApp doit être utilisé dans AppProvider.')
  return context
}
