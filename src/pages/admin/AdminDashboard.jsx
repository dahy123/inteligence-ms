import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../../contexts/AppContext'
import { formatAriary } from '../../lib/format'
import Icon from '../../components/Icon'
import { formatDateTime, StatusChip } from './adminUi'

function StatCard({ label, value, detail, tone = 'text-white', to }) {
  const content = (
    <>
      <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">{label}</p>
      <p className={`mt-2 text-xl font-bold ${tone}`}>{value}</p>
      {detail && <p className="mt-1 text-xs text-slate-500">{detail}</p>}
    </>
  )
  return to ? (
    <Link to={to} className="card block transition hover:border-gold/40">
      {content}
    </Link>
  ) : (
    <div className="card">{content}</div>
  )
}

export default function AdminDashboard() {
  const { apiRequest, showToast } = useApp()
  const [data, setData] = useState(null)

  useEffect(() => {
    apiRequest('/api/admin/dashboard')
      .then(setData)
      .catch((error) => showToast(error.message, 'error'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!data) {
    return <p className="py-16 text-center text-sm text-slate-400">Chargement…</p>
  }

  const recharge = data.totals.recharge
  const retrait = data.totals.retrait

  return (
    <div className="space-y-6 animate-rise">
      <div>
        <p className="section-title">Administration</p>
        <h1 className="mt-1 text-xl font-bold text-white">Tableau de bord</h1>
      </div>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Recharges à vérifier"
          value={recharge['En attente'].count}
          detail={formatAriary(recharge['En attente'].total)}
          tone={recharge['En attente'].count ? 'text-gold' : 'text-white'}
          to="/admin/recharges"
        />
        <StatCard
          label="Retraits à payer"
          value={retrait['En attente'].count}
          detail={formatAriary(retrait['En attente'].total)}
          tone={retrait['En attente'].count ? 'text-gold' : 'text-white'}
          to="/admin/retraits"
        />
        <StatCard
          label="Membres"
          value={data.members.total}
          detail={`${data.members.vip} avec un VIP actif`}
        />
        <StatCard
          label="Soldes des membres"
          value={formatAriary(data.balances)}
          detail="Capital disponible cumulé"
        />
      </section>

      <section className="card flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
            Commissions de parrainage versées
          </p>
          <p className="mt-1 text-lg font-bold text-gold">{formatAriary(data.commissions.total)}</p>
          <p className="text-xs text-slate-500">{data.commissions.count} commission(s) · 10 % du prix VIP</p>
        </div>
        <Icon name="users" size={24} className="text-gold" />
      </section>

      <section className="grid gap-3 lg:grid-cols-2">
        <div className="card space-y-2">
          <p className="flex items-center gap-2 text-sm font-semibold text-white">
            <Icon name="down" size={16} className="text-money" />
            Recharges
          </p>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-xl bg-ink-800/60 p-3">
              <p className="text-xs text-slate-400">Validées</p>
              <p className="font-bold text-money">{formatAriary(recharge['Validé'].total)}</p>
              <p className="text-xs text-slate-500">{recharge['Validé'].count} demande(s)</p>
            </div>
            <div className="rounded-xl bg-ink-800/60 p-3">
              <p className="text-xs text-slate-400">Refusées</p>
              <p className="font-bold text-rose-300">{recharge['Refusé'].count}</p>
              <p className="text-xs text-slate-500">{formatAriary(recharge['Refusé'].total)}</p>
            </div>
          </div>
        </div>
        <div className="card space-y-2">
          <p className="flex items-center gap-2 text-sm font-semibold text-white">
            <Icon name="up" size={16} className="text-rose-300" />
            Retraits
          </p>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="rounded-xl bg-ink-800/60 p-3">
              <p className="text-xs text-slate-400">Payés</p>
              <p className="font-bold text-white">{formatAriary(retrait['Validé'].total)}</p>
              <p className="text-xs text-slate-500">{retrait['Validé'].count} demande(s)</p>
            </div>
            <div className="rounded-xl bg-ink-800/60 p-3">
              <p className="text-xs text-slate-400">Refusés (remboursés)</p>
              <p className="font-bold text-rose-300">{retrait['Refusé'].count}</p>
              <p className="text-xs text-slate-500">{formatAriary(retrait['Refusé'].total)}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="card">
        <p className="mb-3 text-sm font-semibold text-white">Dernières demandes</p>
        {data.recent.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">Aucune demande pour le moment.</p>
        ) : (
          <ul className="divide-y divide-line/60">
            {data.recent.map((item) => (
              <li key={item.id}>
                <Link
                  to={item.direction === 'recharge' ? '/admin/recharges' : '/admin/retraits'}
                  className="flex items-center gap-3 py-2.5 text-sm transition hover:text-gold"
                >
                  <Icon
                    name={item.direction === 'recharge' ? 'down' : 'up'}
                    size={15}
                    className={item.direction === 'recharge' ? 'text-money' : 'text-rose-300'}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-slate-200">{item.userName}</span>
                    <span className="block text-xs text-slate-500">
                      {item.operator} · {formatDateTime(item.createdAt)}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block font-semibold text-slate-100">{formatAriary(item.amount)}</span>
                    <StatusChip status={item.status} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
