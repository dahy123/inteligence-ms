import { useCallback, useEffect, useState } from 'react'
import { useApp } from '../contexts/AppContext'
import { formatAriary } from '../lib/format'
import { apiUrl } from '../lib/apiUrl'
import Icon from '../components/Icon'

const DIRECTIONS = [
  { id: 'recharge', label: 'Recharges', icon: 'down' },
  { id: 'retrait', label: 'Retraits', icon: 'up' },
]

function formatDateTime(isoDate) {
  if (!isoDate) return '—'
  return new Date(isoDate).toLocaleString('fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function StatusChip({ status }) {
  const tone =
    status === 'Validé'
      ? 'border-money/30 text-money'
      : status === 'Refusé'
        ? 'border-rose-500/30 text-rose-400'
        : 'border-gold/30 text-gold'
  return <span className={`chip ${tone}`}>{status}</span>
}

function RequestCard({ item, onDecide }) {
  const [showProof, setShowProof] = useState(false)
  const [mode, setMode] = useState(null) // 'approve' | 'reject' | null
  const [note, setNote] = useState('')
  const [reference, setReference] = useState('')
  const [busy, setBusy] = useState(false)
  const isWithdrawal = item.direction === 'retrait'
  const pending = item.status === 'En attente'

  async function submit(decision) {
    setBusy(true)
    const ok = await onDecide(item.id, {
      decision,
      note: note.trim(),
      payoutReference: reference.trim(),
    })
    setBusy(false)
    if (ok) setMode(null)
  }

  function startApprove() {
    // A recharge has nothing to fill in: approve directly. A withdrawal needs the transfer reference.
    if (isWithdrawal) setMode('approve')
    else submit('approve')
  }

  return (
    <article className="card space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">{item.userName}</p>
          <p className="truncate text-xs text-slate-400">{item.userEmail}</p>
        </div>
        <div className="text-right">
          <p className={`text-base font-bold ${isWithdrawal ? 'text-rose-300' : 'text-money'}`}>
            {formatAriary(item.amount)}
          </p>
          <StatusChip status={item.status} />
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        <dt className="text-slate-500">Opérateur</dt>
        <dd className="text-right text-slate-200">{item.operator}</dd>
        <dt className="text-slate-500">{isWithdrawal ? 'Numéro à payer' : 'Numéro du membre'}</dt>
        <dd className="text-right font-mono text-slate-200">{item.phone}</dd>
        <dt className="text-slate-500">Demandé le</dt>
        <dd className="text-right text-slate-200">{formatDateTime(item.createdAt)}</dd>
        {!pending && (
          <>
            <dt className="text-slate-500">Traité le</dt>
            <dd className="text-right text-slate-200">
              {formatDateTime(item.processedAt)}
              {item.decidedBy ? ` · ${item.decidedBy}` : ''}
            </dd>
          </>
        )}
        {item.payoutReference && (
          <>
            <dt className="text-slate-500">Référence</dt>
            <dd className="text-right font-mono text-slate-200">{item.payoutReference}</dd>
          </>
        )}
        {item.decisionNote && (
          <>
            <dt className="text-slate-500">Motif</dt>
            <dd className="text-right text-slate-200">{item.decisionNote}</dd>
          </>
        )}
      </dl>

      {item.hasProof && (
        <div>
          <button
            type="button"
            onClick={() => setShowProof((value) => !value)}
            className="text-xs font-semibold text-gold hover:text-gold-soft"
          >
            {showProof ? 'Masquer la preuve' : 'Voir la preuve du transfert'}
          </button>
          {showProof && (
            <a
              href={apiUrl(`/api/admin/payment-requests/${item.id}/proof`)}
              target="_blank"
              rel="noreferrer"
              className="mt-2 block"
            >
              <img
                src={apiUrl(`/api/admin/payment-requests/${item.id}/proof`)}
                alt={`Preuve de la recharge de ${item.userName}`}
                className="max-h-96 w-full rounded-xl border border-line object-contain"
              />
            </a>
          )}
        </div>
      )}

      {pending && mode === null && (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn-ghost text-rose-400" onClick={() => setMode('reject')} disabled={busy}>
            <Icon name="close" size={15} />
            Refuser
          </button>
          <button type="button" className="btn-primary" onClick={startApprove} disabled={busy}>
            <Icon name="check" size={15} />
            {isWithdrawal ? 'Marquer payé' : 'Valider'}
          </button>
        </div>
      )}

      {pending && mode === 'approve' && (
        <div className="space-y-2">
          <label className="block text-xs text-slate-400" htmlFor={`ref-${item.id}`}>
            Référence du transfert envoyé au {item.phone}
          </label>
          <input
            id={`ref-${item.id}`}
            className="field"
            value={reference}
            onChange={(event) => setReference(event.target.value)}
            placeholder="Ex. MP261126.1234.A56789"
            autoFocus
          />
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn-ghost" onClick={() => setMode(null)} disabled={busy}>
              Annuler
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => submit('approve')}
              disabled={busy || !reference.trim()}
            >
              Confirmer le paiement
            </button>
          </div>
        </div>
      )}

      {pending && mode === 'reject' && (
        <div className="space-y-2">
          <label className="block text-xs text-slate-400" htmlFor={`note-${item.id}`}>
            Motif du refus (visible dans l’historique admin)
            {isWithdrawal && ' — le montant sera rendu au membre'}
          </label>
          <textarea
            id={`note-${item.id}`}
            className="field min-h-20"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Ex. Transfert introuvable sur le compte marchand"
            autoFocus
          />
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn-ghost" onClick={() => setMode(null)} disabled={busy}>
              Annuler
            </button>
            <button
              type="button"
              className="btn-primary bg-rose-500 text-white hover:bg-rose-400"
              onClick={() => submit('reject')}
              disabled={busy || !note.trim()}
            >
              Confirmer le refus
            </button>
          </div>
        </div>
      )}
    </article>
  )
}

export default function Admin() {
  const { apiRequest, showToast } = useApp()
  const [direction, setDirection] = useState('recharge')
  const [status, setStatus] = useState('pending')
  const [summary, setSummary] = useState(null)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [nextSummary, nextItems] = await Promise.all([
        apiRequest('/api/admin/summary'),
        apiRequest(`/api/admin/payment-requests?direction=${direction}&status=${status}`),
      ])
      setSummary(nextSummary)
      setItems(nextItems)
    } catch (error) {
      showToast(error.message, 'error')
    } finally {
      setLoading(false)
    }
    // apiRequest and showToast are recreated on each render of the provider.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [direction, status])

  useEffect(() => {
    load()
  }, [load])

  async function decide(id, body) {
    try {
      await apiRequest(`/api/admin/payment-requests/${id}/decision`, {
        method: 'POST',
        body: JSON.stringify(body),
      })
      showToast(body.decision === 'approve' ? 'Demande validée.' : 'Demande refusée.')
      load()
      return true
    } catch (error) {
      showToast(error.message, 'error')
      load()
      return false
    }
  }

  return (
    <div className="space-y-5 animate-rise">
      <div>
        <p className="section-title">Administration</p>
        <h1 className="mt-1 text-lg font-bold text-white">Paiements Mobile Money</h1>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-2xl border border-line bg-ink-900/70 p-1">
        {DIRECTIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setDirection(item.id)}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition ${
              direction === item.id ? 'bg-gold text-ink-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            <Icon name={item.icon} size={15} />
            {item.label}
            {summary?.[item.id]?.count > 0 && (
              <span className="rounded-full bg-rose-500 px-1.5 text-[11px] text-white">
                {summary[item.id].count}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          {[
            ['pending', 'En attente'],
            ['processed', 'Traitées'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setStatus(id)}
              className={`chip ${status === id ? 'border-gold/40 text-gold' : ''}`}
            >
              {label}
            </button>
          ))}
        </div>
        <button type="button" onClick={load} className="chip" disabled={loading}>
          Actualiser
        </button>
      </div>

      {status === 'pending' && summary && (
        <p className="text-xs text-slate-400">
          {summary[direction].count} demande(s) en attente ·{' '}
          {formatAriary(summary[direction].total)}
        </p>
      )}

      {loading && items.length === 0 ? (
        <p className="py-10 text-center text-sm text-slate-400">Chargement…</p>
      ) : items.length === 0 ? (
        <p className="card py-10 text-center text-sm text-slate-400">
          Aucune demande {status === 'pending' ? 'en attente' : 'traitée'}.
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <RequestCard key={item.id} item={item} onDecide={decide} />
          ))}
        </div>
      )}
    </div>
  )
}
