import { useEffect, useState } from 'react'
import { useApp } from '../../contexts/AppContext'
import OperatorLogo from '../../components/OperatorLogo'
import Icon from '../../components/Icon'
import { formatDateTime } from './adminUi'

// Format phone number as 03x xx xxx xx (e.g., 034 12 345 67)
function formatPhone(value) {
  const digits = String(value || '').replace(/\D/g, '')
  if (digits.length <= 3) return digits
  if (digits.length <= 5) return `${digits.slice(0, 3)} ${digits.slice(3)}`
  if (digits.length <= 8) return `${digits.slice(0, 3)} ${digits.slice(3, 5)} ${digits.slice(5)}`
  return `${digits.slice(0, 3)} ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`
}

const DISPLAY_NAMES = {
  mvola: 'YAS / MVola',
  orange: 'Orange Money',
  airtel: 'Airtel Money',
}

function OperatorForm({ operator, onSave }) {
  const [merchantNumber, setMerchantNumber] = useState(operator.merchantNumber)
  const [accountName, setAccountName] = useState(operator.accountName)
  const [enabled, setEnabled] = useState(operator.enabled)
  const [busy, setBusy] = useState(false)
  const dirty =
    merchantNumber !== operator.merchantNumber ||
    accountName !== operator.accountName ||
    enabled !== operator.enabled

  async function handleSubmit(event) {
    event.preventDefault()
    setBusy(true)
    const saved = await onSave(operator.id, { merchantNumber, accountName, enabled })
    setBusy(false)
    if (saved) {
      setMerchantNumber(saved.merchantNumber)
      setAccountName(saved.accountName)
      setEnabled(saved.enabled)
    }
  }

  const live = operator.enabled && operator.merchantNumber

  return (
    <form onSubmit={handleSubmit} className="card space-y-4">
      <div className="flex items-center gap-3">
        <OperatorLogo id={operator.id} size={36} />
        <div className="flex-1">
          <p className="text-sm font-semibold text-white">{DISPLAY_NAMES[operator.id] || operator.name}</p>
          <p className={`text-xs ${live ? 'text-money' : 'text-rose-300'}`}>
            {live ? 'Recharges ouvertes' : 'Recharges fermées'}
          </p>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(event) => setEnabled(event.target.checked)}
            className="h-4 w-4 accent-[var(--color-gold)]"
          />
          Actif
        </label>
      </div>

      <div>
        <label htmlFor={`number-${operator.id}`} className="mb-1 block text-xs font-medium text-slate-400">
          Numéro marchand
        </label>
        <input
          id={`number-${operator.id}`}
          className="field font-mono"
          inputMode="tel"
          placeholder="Ex. 034 12 345 67"
          value={merchantNumber}
          onChange={(event) => setMerchantNumber(formatPhone(event.target.value))}
        />
      </div>

      <div>
        <label htmlFor={`name-${operator.id}`} className="mb-1 block text-xs font-medium text-slate-400">
          Nom du titulaire (affiché aux membres, facultatif)
        </label>
        <input
          id={`name-${operator.id}`}
          className="field"
          placeholder="Ex. SMART CAPITAL SARL"
          value={accountName}
          maxLength={80}
          onChange={(event) => setAccountName(event.target.value)}
        />
      </div>

      {operator.updatedAt && (
        <p className="text-[11px] text-slate-500">
          Modifié le {formatDateTime(operator.updatedAt)}
          {operator.updatedBy ? ` par ${operator.updatedBy}` : ''}
        </p>
      )}

      <button type="submit" className="btn-primary w-full" disabled={busy || !dirty}>
        <Icon name="check" size={15} />
        Enregistrer
      </button>
    </form>
  )
}

export default function AdminMerchants() {
  const { apiRequest, showToast } = useApp()
  const [operators, setOperators] = useState(null)

  useEffect(() => {
    apiRequest('/api/admin/payment-operators')
      .then(setOperators)
      .catch((error) => showToast(error.message, 'error'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function save(id, body) {
    try {
      const next = await apiRequest(`/api/admin/payment-operators/${id}`, {
        method: 'PUT',
        body: JSON.stringify(body),
      })
      setOperators(next)
      showToast('Numéro marchand enregistré.')
      return next.find((operator) => operator.id === id)
    } catch (error) {
      showToast(error.message, 'error')
      return null
    }
  }

  return (
    <div className="space-y-5 animate-rise">
      <div>
        <p className="section-title">Administration</p>
        <h1 className="mt-1 text-xl font-bold text-white">Numéros marchands</h1>
        <p className="mt-1 max-w-2xl text-xs text-slate-400">
          Ces numéros s’affichent aux membres sur la page de recharge. Un opérateur sans numéro ou
          désactivé n’accepte plus de nouvelles recharges. Les demandes déjà envoyées gardent le
          numéro utilisé au moment de la recharge.
        </p>
      </div>

      {!operators ? (
        <p className="py-10 text-center text-sm text-slate-400">Chargement…</p>
      ) : (
        <div className="grid gap-3 lg:grid-cols-3">
          {operators.map((operator) => (
            <OperatorForm key={`${operator.id}-${operator.updatedAt}`} operator={operator} onSave={save} />
          ))}
        </div>
      )}
    </div>
  )
}
