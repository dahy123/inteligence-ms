import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../../contexts/AppContext'
import { formatAriary, formatDate } from '../../lib/format'
import Icon from '../../components/Icon'
import { formatDateTime, StatusChip } from './adminUi'
import { RoleChips } from './AdminUsers'
import DeleteUserModal from './DeleteUserModal'

function Info({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 text-sm">
      <span className="text-slate-400">{label}</span>
      <span className="text-right text-slate-200">{children}</span>
    </div>
  )
}

export default function AdminUserDetail() {
  const { id } = useParams()
  const { apiRequest, showToast } = useApp()
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('transactions')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    setData(null)
    apiRequest(`/api/admin/users/${id}`)
      .then(setData)
      .catch((error) => showToast(error.message, 'error'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  if (!data) {
    return <p className="py-16 text-center text-sm text-slate-400">Chargement…</p>
  }

  const { user, transactions, requests, referrals } = data
  const tabs = [
    ['transactions', `Historique (${transactions.length})`],
    ['requests', `Paiements (${requests.length})`],
    ['referrals', `Filleuls (${referrals.length})`],
  ]

  return (
    <div className="space-y-5 animate-rise">
      <Link to="/admin/utilisateurs" className="inline-flex items-center gap-1 text-xs font-semibold text-gold hover:text-gold-soft">
        <Icon name="chevron" size={13} className="rotate-180" />
        Utilisateurs
      </Link>

      <section className="card flex flex-wrap items-center gap-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gold text-lg font-bold text-ink-950">
          {user.name
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0].toUpperCase())
            .join('')}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-bold text-white">{user.name}</h1>
          <p className="truncate text-sm text-slate-400">{user.email || user.phone}</p>
          <div className="mt-1.5"><RoleChips user={user} /></div>
        </div>
        {user.role !== 'admin' && (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="btn-ghost px-3 py-2 text-rose-400 hover:border-rose-400/40 hover:text-rose-400"
          >
            <Icon name="trash" size={15} />
            Supprimer
          </button>
        )}
      </section>

      {confirmDelete && (
        <DeleteUserModal
          user={user}
          onClose={() => setConfirmDelete(false)}
          onDeleted={() => navigate('/admin/utilisateurs', { replace: true })}
        />
      )}

      <section className="grid grid-cols-3 gap-3">
        {[
          ['Solde', user.balance, 'text-white'],
          ['Gains', user.totalEarned, 'text-money'],
          ['Retiré', user.totalWithdrawn, 'text-slate-200'],
        ].map(([label, value, tone]) => (
          <div key={label} className="card">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">{label}</p>
            <p className={`mt-1 text-sm font-bold sm:text-lg ${tone}`}>{formatAriary(value)}</p>
          </div>
        ))}
      </section>

      <section className="card divide-y divide-line/60 py-2">
        <Info label="Téléphone"><span className="font-mono">{user.phone || '—'}</span></Info>
        <Info label="Inscrit le">{formatDate(user.joinedAt)}</Info>
        <Info label="Niveau VIP">
          {user.vipActive ? `V${user.vipLevel} jusqu’au ${formatDate(user.vipExpiresAt)}` : 'Gratuit'}
        </Info>
        <Info label="Code d’invitation"><span className="font-mono">{user.referralCode}</span></Info>
        <Info label="Parrain">
          {user.referredBy ? `${user.referredBy} (${user.referredByEmail || user.referredByPhone})` : '—'}
        </Info>
      </section>

      <div className="flex flex-wrap gap-2">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`chip ${tab === key ? 'border-gold/40 text-gold' : ''}`}
          >
            {label}
          </button>
        ))}
      </div>

      <section className="card">
        {tab === 'transactions' && (
          transactions.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">Aucune opération.</p>
          ) : (
            <ul className="divide-y divide-line/60">
              {transactions.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-2.5 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-slate-200">{item.label}</span>
                    <span className="block text-xs text-slate-500">{formatDateTime(item.date)}</span>
                  </span>
                  <span className="text-right">
                    <span className={`block font-semibold ${item.amount < 0 ? 'text-rose-300' : 'text-money'}`}>
                      {item.amount > 0 ? '+' : ''}{formatAriary(item.amount)}
                    </span>
                    <StatusChip status={item.status} />
                  </span>
                </li>
              ))}
            </ul>
          )
        )}

        {tab === 'requests' && (
          requests.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">Aucune recharge ni retrait.</p>
          ) : (
            <ul className="divide-y divide-line/60">
              {requests.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-2.5 text-sm">
                  <Icon
                    name={item.direction === 'recharge' ? 'down' : 'up'}
                    size={15}
                    className={item.direction === 'recharge' ? 'text-money' : 'text-rose-300'}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-slate-200">
                      {item.direction === 'recharge' ? 'Recharge' : 'Retrait'} {item.operator}
                    </span>
                    <span className="block truncate font-mono text-xs text-slate-500">
                      {item.transactionReference || item.payoutReference || item.phone} · {formatDateTime(item.createdAt)}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block font-semibold text-slate-100">{formatAriary(item.amount)}</span>
                    <StatusChip status={item.status} />
                  </span>
                </li>
              ))}
            </ul>
          )
        )}

        {tab === 'referrals' && (
          referrals.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">Aucun filleul.</p>
          ) : (
            <ul className="divide-y divide-line/60">
              {referrals.map((item) => (
                <li key={item.id}>
                  <Link
                    to={`/admin/utilisateurs/${item.id}`}
                    className="flex items-center gap-3 py-2.5 text-sm transition hover:text-gold"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-slate-200">{item.name}</span>
                      <span className="block truncate text-xs text-slate-500">{item.email || item.phone}</span>
                    </span>
                    <span className="text-xs text-slate-400">{formatDate(item.joinedAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )
        )}
      </section>
    </div>
  )
}
