import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useApp } from '../contexts/AppContext'
import {
  WITHDRAW_CLOSE_HOUR,
  WITHDRAW_FEE_RATE,
  WITHDRAW_MIN,
  WITHDRAW_OPEN_HOUR,
  WITHDRAW_PROCESSING_HOURS,
  isWithdrawWindowOpen,
  withdrawFee,
} from '../lib/withdrawRules'
import { formatAriary, formatDate } from '../lib/format'
// Format phone number as 03x xx xxx xx (e.g., 034 12 345 67)
function formatPhone(value) {
  const digits = String(value || '').replace(/\D/g, '')
  if (digits.length <= 3) return digits
  if (digits.length <= 5) return `${digits.slice(0, 3)} ${digits.slice(3)}`
  if (digits.length <= 8) return `${digits.slice(0, 3)} ${digits.slice(3, 5)} ${digits.slice(5)}`
  return `${digits.slice(0, 3)} ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`
}
import Icon from '../components/Icon'
import OperatorLogo from '../components/OperatorLogo'

const RECHARGE_AMOUNTS = [5000, 10000, 50000, 100000]
const WITHDRAW_AMOUNTS = [5000, 10000, 25000, 50000]

// Les numéros marchands sont gérés dans l'espace admin (Numéros marchands).
const OPERATORS = [
  { id: 'mvola', name: 'MVola', displayName: 'YAS / MVola' },
  { id: 'orange', name: 'Orange Money', displayName: 'Orange Money' },
  { id: 'airtel', name: 'Airtel Money', displayName: 'Airtel Money' },
]

const TYPE_ICONS = {
  recharge: 'down',
  retrait: 'up',
  tache: 'check',
  bonus: 'spark',
  vip: 'crown',
  campagne: 'megaphone',
  affiliation: 'users',
}

export default function Wallet() {
  const { wallet, transactions, recharge, withdraw, showToast, apiRequest } = useApp()
  const [merchantAccounts, setMerchantAccounts] = useState(null)

  useEffect(() => {
    apiRequest('/api/payment-operators')
      .then((rows) => setMerchantAccounts(Object.fromEntries(rows.map((row) => [row.id, row]))))
      .catch(() => setMerchantAccounts({}))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const [searchParams] = useSearchParams()
  const [tab, setTab] = useState(() => searchParams.get('tab') === 'retrait' ? 'retrait' : 'recharge')
  const [rechargeValue, setRechargeValue] = useState('')
  const [withdrawValue, setWithdrawValue] = useState('')
  const [operatorId, setOperatorId] = useState('')
  const [reference, setReference] = useState('')
  const [withdrawOperatorId, setWithdrawOperatorId] = useState('')
  const [withdrawPhone, setWithdrawPhone] = useState('')
  const [withdrawPassword, setWithdrawPassword] = useState('')
  const [withdrawOpen, setWithdrawOpen] = useState(() => isWithdrawWindowOpen())

  useEffect(() => {
    const timer = setInterval(() => setWithdrawOpen(isWithdrawWindowOpen()), 30000)
    return () => clearInterval(timer)
  }, [])

  const selectedOperator = OPERATORS.find((item) => item.id === operatorId)
  const merchant = merchantAccounts?.[operatorId]
  const operator = selectedOperator && merchant?.available
    ? { ...selectedOperator, number: merchant.merchantNumber, accountName: merchant.accountName }
    : null
  const withdrawOperator = OPERATORS.find((item) => item.id === withdrawOperatorId)

  // Les boutons d'envoi ne s'activent que lorsque tous les champs du formulaire sont remplis.
  const rechargeAmount = Number(rechargeValue)
  const canRecharge = Boolean(operator) && rechargeAmount > 0 && reference.trim().length >= 4
  const withdrawAmount = Number(withdrawValue)
  const withdrawFeeAmount = withdrawAmount > 0 ? withdrawFee(withdrawAmount) : 0
  const withdrawAmountValid = Number.isInteger(withdrawAmount) && withdrawAmount >= WITHDRAW_MIN
  const canWithdraw =
    withdrawOpen &&
    Boolean(withdrawOperator) &&
    withdrawPhone.replace(/\D/g, '').length >= 8 &&
    withdrawAmountValid &&
    withdrawPassword.length > 0

  function copyOperatorNumber() {
    if (!operator) return
    navigator.clipboard
      .writeText(operator.number)
      .then(() => showToast('Numéro copié.'))
      .catch(() => showToast('Impossible de copier le numéro.', 'error'))
  }

  async function handleRecharge(event) {
    event.preventDefault()
    if (!operator) {
      showToast('Choisissez un opérateur Mobile Money.', 'error')
      return
    }
    const amount = Number(rechargeValue)
    if (!Number.isFinite(amount) || amount <= 0) {
      showToast('Saisissez un montant valide.', 'error')
      return
    }
    if (reference.trim().length < 4) {
      showToast('Saisissez la référence de la transaction.', 'error')
      return
    }
    const result = await recharge(amount, operator.name, reference.trim())
    if (!result.ok) {
      showToast(result.error, 'error')
      return
    }
    showToast(`Demande de recharge ${operator.name} enregistrée, en attente de vérification.`)
    setRechargeValue('')
    setOperatorId('')
    setReference('')
  }

  async function handleWithdraw(event) {
    event.preventDefault()
    const amount = Number(withdrawValue)
    if (!withdrawOperator) {
      showToast('Choisissez un opérateur Mobile Money.', 'error')
      return
    }
    const result = await withdraw(
      amount,
      withdrawOperator.name,
      withdrawPhone,
      withdrawPassword,
    )
    if (!result.ok) {
      showToast(result.error, 'error')
      return
    }
    showToast(`Demande de retrait enregistrée pour vérification.`)
    setWithdrawValue('')
    setWithdrawPhone('')
    setWithdrawPassword('')
  }

  return (
    <div className="space-y-6 animate-rise">
      <section>
        <h1 className="text-xl font-bold text-white">Portefeuille</h1>
        <p className="mt-1 text-sm text-slate-400">
          Rechargez ou retirez votre capital par Mobile Money.
        </p>
      </section>

      <div className="rounded-3xl border border-gold/25 bg-gradient-to-br from-ink-800 via-ink-900 to-ink-950 p-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
          Capital disponible
        </p>
        <p className="mt-1 text-3xl font-bold text-white">{formatAriary(wallet.balance)}</p>
        <div className="mt-3 flex gap-2 text-xs text-slate-400">
          <span className="chip">Gains : {formatAriary(wallet.totalEarned)}</span>
          <span className="chip">Retirés : {formatAriary(wallet.totalWithdrawn)}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-2xl border border-line bg-ink-900/70 p-1">
        <button
          type="button"
          onClick={() => setTab('recharge')}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition ${
            tab === 'recharge' ? 'bg-gold text-ink-950' : 'text-slate-300 hover:text-white'
          }`}
        >
          <Icon name="down" size={15} />
          Recharger
        </button>
        <button
          type="button"
          onClick={() => setTab('retrait')}
          className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition ${
            tab === 'retrait' ? 'bg-gold text-ink-950' : 'text-slate-300 hover:text-white'
          }`}
        >
          <Icon name="up" size={15} />
          Retirer
        </button>
      </div>

      {tab === 'recharge' && (
      <form onSubmit={handleRecharge} className="card space-y-4">
        <div>
          <p className="mb-2 text-xs text-slate-400">Opérateur Mobile Money</p>
          <div className="grid grid-cols-3 gap-2">
            {OPERATORS.map((item) => {
              const unavailable = merchantAccounts !== null && !merchantAccounts[item.id]?.available
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setOperatorId(item.id)}
                  disabled={unavailable}
                  aria-label={unavailable ? `${item.displayName} (indisponible)` : item.displayName}
                  title={unavailable ? `${item.displayName} : indisponible` : item.displayName}
                  aria-pressed={operatorId === item.id}
                  className={`relative flex h-14 items-center justify-center rounded-xl border px-2 py-2.5 text-center transition disabled:cursor-not-allowed disabled:opacity-35 ${
                    operatorId === item.id
                      ? 'border-gold bg-gold/10'
                      : 'border-line bg-ink-800/40 hover:border-gold/40'
                  }`}
                >
                  <OperatorLogo id={item.id} />
                  {unavailable && (
                    <span className="absolute inset-x-0 bottom-0.5 text-[9px] font-semibold text-slate-300">
                      Indisponible
                    </span>
                  )}
                </button>
              )
            })}
          </div>
          {merchantAccounts !== null && !OPERATORS.some((item) => merchantAccounts[item.id]?.available) && (
            <p className="mt-2 text-xs text-rose-300">
              Les recharges sont momentanément indisponibles. Réessayez plus tard ou contactez le support.
            </p>
          )}
        </div>

        {operator && (
          <div className="rounded-xl border border-gold/30 bg-gold/5 p-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="flex items-center gap-2 text-[11px] text-slate-400">
                  <OperatorLogo id={operator.id} size={24} />
                  <span>
                    <span className="block text-slate-500">Paiement avec</span>
                    <span className="block font-semibold text-slate-200">{operator.displayName}</span>
                  </span>
                </p>
                <p className="text-base font-bold tracking-wide text-gold">{operator.number}</p>
                {operator.accountName && (
                  <p className="text-[11px] text-slate-400">Au nom de {operator.accountName}</p>
                )}
              </div>
              <button
                type="button"
                onClick={copyOperatorNumber}
                className="rounded-lg border border-gold/30 p-2 text-gold transition hover:bg-gold/10"
                aria-label="Copier le numéro"
              >
                <Icon name="copy" size={15} />
              </button>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              Envoyez le montant à ce numéro par {operator.displayName}, puis saisissez ci-dessous
              la référence de la transaction reçue par SMS.
            </p>
          </div>
        )}

        <input
          type="number"
          min="0"
          step="500"
          className="field"
          placeholder="Montant en Ariary"
          value={rechargeValue}
          onChange={(event) => setRechargeValue(event.target.value)}
          required
        />

        <div className="flex flex-wrap gap-2">
          {RECHARGE_AMOUNTS.map((amount) => (
            <button
              key={amount}
              type="button"
              onClick={() => setRechargeValue(String(amount))}
              className="rounded-full border border-line px-3 py-1.5 text-xs text-slate-300 transition hover:border-gold/40 hover:text-gold"
            >
              {formatAriary(amount)}
            </button>
          ))}
        </div>

        <div>
          <label htmlFor="recharge-reference" className="mb-1 block text-xs font-medium text-slate-400">
            Référence de la transaction
          </label>
          <input
            id="recharge-reference"
            className="field font-mono uppercase"
            placeholder="Ex. MP261126.1234.A56789"
            value={reference}
            onChange={(event) => setReference(event.target.value)}
            autoComplete="off"
            maxLength={60}
            required
          />
          <p className="mt-1 text-[11px] text-slate-500">
            Elle figure dans le SMS de confirmation de votre opérateur. Votre recharge est créditée
            après vérification.
          </p>
        </div>

        <button type="submit" className="btn-primary w-full" disabled={!canRecharge}>
          <Icon name="down" size={16} />
          Envoyer la recharge
        </button>
      </form>
      )}

      {tab === 'retrait' && (
      <form onSubmit={handleWithdraw} className="card space-y-3">
        <div
          className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${
            withdrawOpen
              ? 'border-money/25 bg-money/5 text-slate-300'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
          }`}
        >
          <Icon name="lock" size={14} className="mt-0.5 shrink-0" />
          <p>
            {withdrawOpen ? 'Guichet ouvert.' : 'Guichet fermé.'} Les retraits sont possibles de{' '}
            {WITHDRAW_OPEN_HOUR}h à {WITHDRAW_CLOSE_HOUR}h (heure de Madagascar).
          </p>
        </div>
        <div>
          <p className="mb-2 text-xs text-slate-400">Opérateur de retrait</p>
          <div className="grid grid-cols-3 gap-2">
            {OPERATORS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setWithdrawOperatorId(item.id)}
                aria-label={item.displayName}
                title={item.displayName}
                aria-pressed={withdrawOperatorId === item.id}
                className={`rounded-xl border px-2 py-2 text-center text-xs font-semibold ${
                  withdrawOperatorId === item.id
                    ? 'border-gold bg-gold/10'
                    : 'border-line bg-ink-800/40'
                }`}
              >
                <span className="flex justify-center">
                  <OperatorLogo id={item.id} />
                </span>
              </button>
            ))}
          </div>
        </div>
        <input
          type="tel"
          className="field"
          placeholder="Numéro Mobile Money du retrait"
          value={withdrawPhone}
          onChange={(event) => setWithdrawPhone(formatPhone(event.target.value))}
          required
        />
        <input
          type="number"
          min={WITHDRAW_MIN}
          step="500"
          className="field"
          placeholder={`Minimum ${formatAriary(WITHDRAW_MIN)}`}
          value={withdrawValue}
          onChange={(event) => setWithdrawValue(event.target.value)}
          required
        />

        <div className="flex flex-wrap gap-2">
          {WITHDRAW_AMOUNTS.map((amount) => (
            <button
              key={amount}
              type="button"
              onClick={() => setWithdrawValue(String(amount))}
              className="rounded-full border border-line px-3 py-1.5 text-xs text-slate-300 transition hover:border-gold/40 hover:text-gold"
            >
              {formatAriary(amount)}
            </button>
          ))}
        </div>

        {withdrawAmount > 0 && (
          <dl className="grid grid-cols-2 gap-y-1 rounded-xl border border-line bg-ink-950/40 px-3 py-2 text-xs">
            <dt className="text-slate-400">Montant débité</dt>
            <dd className="text-right text-slate-200">{formatAriary(withdrawAmount)}</dd>
            <dt className="text-slate-400">Frais de retrait ({Math.round(WITHDRAW_FEE_RATE * 100)} %)</dt>
            <dd className="text-right text-rose-300">− {formatAriary(withdrawFeeAmount)}</dd>
            <dt className="font-semibold text-slate-200">Vous recevez</dt>
            <dd className="text-right font-bold text-money">
              {formatAriary(Math.max(withdrawAmount - withdrawFeeAmount, 0))}
            </dd>
          </dl>
        )}

        <div>
          <label htmlFor="withdrawPassword" className="mb-1 block text-xs text-slate-400">
            Mot de passe du compte
          </label>
          <input
            id="withdrawPassword"
            type="password"
            autoComplete="current-password"
            className="field"
            placeholder="Confirmez votre mot de passe"
            value={withdrawPassword}
            onChange={(event) => setWithdrawPassword(event.target.value)}
            required
          />
        </div>

        <p className="text-[11px] text-slate-500">
          Minimum {formatAriary(WITHDRAW_MIN)}. Le retrait est traité sous{' '}
          {WITHDRAW_PROCESSING_HOURS} heures. Si vous ne recevez pas le paiement après ce délai,
          contactez l’administrateur.
        </p>

        <button type="submit" className="btn-primary w-full" disabled={!canWithdraw}>
          <Icon name="up" size={16} />
          Demander le retrait
        </button>
      </form>
      )}

      <section>
        <h2 className="section-title mb-3">Historique</h2>

        {transactions.length === 0 ? (
          <div className="card text-center text-sm text-slate-400">
            Aucune opération pour le moment.
          </div>
        ) : (
          <div className="divide-y divide-line/60 rounded-2xl border border-line bg-ink-900/70">
            {transactions.map((entry) => (
              <div key={entry.id} className="flex items-center gap-3 p-3">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                    entry.amount >= 0 ? 'bg-money/10 text-money' : 'bg-rose-500/10 text-rose-400'
                  }`}
                >
                  <Icon name={TYPE_ICONS[entry.type] || 'wallet'} size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-slate-200">
                    {entry.type === 'tache'
                      ? 'Cadeau quotidien'
                      : entry.type === 'bonus'
                        ? 'Cadeau bonus'
                        : entry.label}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {formatDate(entry.date)} · {entry.status}
                  </p>
                </div>
                <span
                  className={`text-sm font-semibold ${
                    entry.amount >= 0 ? 'text-money' : 'text-rose-400'
                  }`}
                >
                  {entry.amount >= 0 ? '+' : ''}
                  {formatAriary(entry.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
