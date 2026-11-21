import { useState } from 'react'
import { useApp, WITHDRAW_MIN } from '../contexts/AppContext'
import { formatAriary, formatDate } from '../lib/format'
import Icon from '../components/Icon'
import ProofUpload from '../components/ProofUpload'

const RECHARGE_AMOUNTS = [5000, 10000, 50000, 100000]
const WITHDRAW_AMOUNTS = [10000, 25000, 50000]

// Numéros de démonstration : à remplacer par les vrais numéros marchands.
const OPERATORS = [
  {
    id: 'mvola',
    name: 'MVola',
    network: 'Telma',
    number: '034 12 345 67',
    tone: 'text-yellow-300',
  },
  {
    id: 'orange',
    name: 'Orange Money',
    network: 'Orange',
    number: '032 12 345 67',
    tone: 'text-orange-300',
  },
  {
    id: 'airtel',
    name: 'Airtel Money',
    network: 'Airtel',
    number: '033 12 345 67',
    tone: 'text-red-300',
  },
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
  const { wallet, transactions, recharge, withdraw, showToast } = useApp()
  const [tab, setTab] = useState('recharge')
  const [rechargeValue, setRechargeValue] = useState('')
  const [withdrawValue, setWithdrawValue] = useState('')
  const [operatorId, setOperatorId] = useState('')
  const [proofUrl, setProofUrl] = useState('')

  const operator = OPERATORS.find((item) => item.id === operatorId)

  function clearProof() {
    if (proofUrl) URL.revokeObjectURL(proofUrl)
    setProofUrl('')
  }

  function copyOperatorNumber() {
    if (!operator) return
    navigator.clipboard
      .writeText(operator.number)
      .then(() => showToast('Numéro copié.'))
      .catch(() => showToast('Impossible de copier le numéro.', 'error'))
  }

  function handleRecharge(event) {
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
    if (!proofUrl) {
      showToast('Ajoutez la capture du transfert.', 'error')
      return
    }
    const result = recharge(amount, operator.name)
    if (!result.ok) {
      showToast(result.error, 'error')
      return
    }
    showToast(`Recharge ${operator.name} de ${formatAriary(amount)} envoyée.`)
    setRechargeValue('')
    setOperatorId('')
    clearProof()
  }

  function handleWithdraw(event) {
    event.preventDefault()
    const amount = Number(withdrawValue)
    const result = withdraw(amount)
    if (!result.ok) {
      showToast(result.error, 'error')
      return
    }
    showToast(`Retrait de ${formatAriary(amount)} enregistré (démo).`)
    setWithdrawValue('')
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
            {OPERATORS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setOperatorId(item.id)}
                className={`rounded-xl border px-2 py-2.5 text-center transition ${
                  operatorId === item.id
                    ? 'border-gold bg-gold/10'
                    : 'border-line bg-ink-800/40 hover:border-gold/40'
                }`}
              >
                <span className={`block text-xs font-bold ${item.tone}`}>{item.name}</span>
                <span className="block text-[10px] text-slate-500">{item.network}</span>
              </button>
            ))}
          </div>
        </div>

        {operator && (
          <div className="rounded-xl border border-gold/30 bg-gold/5 p-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] text-slate-400">Numéro {operator.name}</p>
                <p className="text-base font-bold tracking-wide text-gold">{operator.number}</p>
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
              Numéro de démonstration. Envoyez le montant par {operator.name}, puis joignez la
              capture du transfert.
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

        <ProofUpload
          value={proofUrl}
          onChange={setProofUrl}
          onError={(message) => showToast(message, 'error')}
          label="Preuve de recharge"
        />

        <button type="submit" className="btn-primary w-full">
          <Icon name="down" size={16} />
          Envoyer la recharge
        </button>
      </form>
      )}

      {tab === 'retrait' && (
      <form onSubmit={handleWithdraw} className="card space-y-3">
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

        <p className="text-[11px] text-slate-500">
          Traitement sous 24 h ouvrées après vérification des tâches.
        </p>

        <button type="submit" className="btn-ghost w-full">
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
                  <p className="truncate text-sm text-slate-200">{entry.label}</p>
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
