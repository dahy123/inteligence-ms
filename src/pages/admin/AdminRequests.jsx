import { useCallback, useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { useApp } from '../../contexts/AppContext'
import { formatAriary } from '../../lib/format'
import { apiUrl } from '../../lib/apiUrl'
import Icon from '../../components/Icon'
import { formatDateTime, StatusChip } from './adminUi'

const TITLES = {
  recharge: {
    title: 'Recharges',
    help: 'Vérifiez chaque référence sur le compte marchand de l’opérateur avant de valider : le solde du membre est crédité immédiatement.',
  },
  retrait: {
    title: 'Retraits',
    help: 'Envoyez le montant au numéro indiqué, puis marquez la demande payée avec la référence du transfert. Un refus rembourse le membre.',
  },
}

function RequestCard({ item, onDecide, onCopy }) {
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

  return (
    <article className="card space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">{item.userName}</p>
          <p className="truncate text-xs text-slate-400">{item.userEmail || item.userPhone}</p>
        </div>
        <div className="text-right">
          <p className={`text-base font-bold ${isWithdrawal ? 'text-rose-300' : 'text-money'}`}>
            {formatAriary(item.amount)}
          </p>
          {isWithdrawal && item.fee > 0 && (
            <p className="text-[11px] text-slate-400">
              À envoyer : <span className="font-semibold text-slate-100">{formatAriary(item.amount - item.fee)}</span>
              <span className="block">frais {formatAriary(item.fee)}</span>
            </p>
          )}
          <StatusChip status={item.status} />
        </div>
      </div>

      {item.transactionReference && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-gold/25 bg-gold/5 px-3 py-2">
          <div className="min-w-0">
            <p className="text-[11px] text-slate-400">Référence de transaction déclarée</p>
            <p className="truncate font-mono text-sm font-semibold text-gold">{item.transactionReference}</p>
          </div>
          <button
            type="button"
            onClick={() => onCopy(item.transactionReference)}
            className="rounded-lg border border-gold/30 p-2 text-gold transition hover:bg-gold/10"
            aria-label="Copier la référence"
          >
            <Icon name="copy" size={14} />
          </button>
        </div>
      )}

      <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        <dt className="text-slate-500">Opérateur</dt>
        <dd className="text-right text-slate-200">{item.operator}</dd>
        {item.merchantNumber && (
          <>
            <dt className="text-slate-500">Envoyé au marchand</dt>
            <dd className="text-right font-mono text-slate-200">{item.merchantNumber}</dd>
          </>
        )}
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
            <dt className="text-slate-500">Référence paiement</dt>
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
            {showProof ? 'Masquer la capture' : 'Voir la capture (ancienne demande)'}
          </button>
          {showProof && (
            <img
              src={apiUrl(`/api/admin/payment-requests/${item.id}/proof`)}
              alt={`Capture du transfert de ${item.userName}`}
              className="mt-2 max-h-96 w-full rounded-xl border border-line object-contain"
            />
          )}
        </div>
      )}

      {pending && mode === null && (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn-ghost text-rose-400" onClick={() => setMode('reject')} disabled={busy}>
            <Icon name="close" size={15} />
            Refuser
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => (isWithdrawal ? setMode('approve') : submit('approve'))}
            disabled={busy}
          >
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
            className="field font-mono"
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
            Motif du refus
            {isWithdrawal && ' (le montant sera rendu au membre)'}
          </label>
          <textarea
            id={`note-${item.id}`}
            className="field min-h-20"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder={isWithdrawal ? 'Ex. Numéro de réception invalide' : 'Ex. Référence introuvable sur le compte marchand'}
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

export default function AdminRequests({ direction }) {
  const { apiRequest, showToast } = useApp()
  const { summary, refreshSummary } = useOutletContext()
  const [status, setStatus] = useState('pending')
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setItems(await apiRequest(`/api/admin/payment-requests?direction=${direction}&status=${status}`))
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
      return true
    } catch (error) {
      showToast(error.message, 'error')
      return false
    } finally {
      load()
      refreshSummary()
    }
  }

  function copy(text) {
    navigator.clipboard
      .writeText(text)
      .then(() => showToast('Référence copiée.'))
      .catch(() => showToast('Impossible de copier.', 'error'))
  }

  const query = search.trim().toLowerCase()
  const visible = query
    ? items.filter((item) =>
        [item.userName, item.userEmail, item.phone, item.transactionReference, item.payoutReference]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(query)),
      )
    : items
  const pendingSummary = summary?.[direction]

  return (
    <div className="space-y-5 animate-rise">
      <div>
        <p className="section-title">Administration</p>
        <h1 className="mt-1 text-xl font-bold text-white">{TITLES[direction].title}</h1>
        <p className="mt-1 max-w-2xl text-xs text-slate-400">{TITLES[direction].help}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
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
            {id === 'pending' && pendingSummary?.count > 0 ? ` (${pendingSummary.count})` : ''}
          </button>
        ))}
        <button type="button" onClick={load} className="chip" disabled={loading}>
          Actualiser
        </button>
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Nom, e-mail, numéro, référence…"
          className="field w-full py-2 sm:ml-auto sm:w-72"
          aria-label="Rechercher une demande"
        />
      </div>

      {status === 'pending' && pendingSummary && (
        <p className="text-xs text-slate-400">
          {pendingSummary.count} demande(s) en attente · {formatAriary(pendingSummary.total)}
        </p>
      )}

      {loading && items.length === 0 ? (
        <p className="py-10 text-center text-sm text-slate-400">Chargement…</p>
      ) : visible.length === 0 ? (
        <p className="card py-10 text-center text-sm text-slate-400">
          {query
            ? 'Aucune demande ne correspond à la recherche.'
            : `Aucune demande ${status === 'pending' ? 'en attente' : 'traitée'}.`}
        </p>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {visible.map((item) => (
            <RequestCard key={item.id} item={item} onDecide={decide} onCopy={copy} />
          ))}
        </div>
      )}
    </div>
  )
}
