import { Link } from 'react-router-dom'
import { useApp } from '../contexts/AppContext'
import { formatAriary, formatDate } from '../lib/format'
import Icon from '../components/Icon'

function activityLabel(entry) {
  if (entry.type === 'tache') return 'Cadeau quotidien'
  if (entry.type === 'bonus' || entry.type === 'campagne') return 'Cadeau bonus'
  return entry.label
}

export default function Dashboard() {
  const { user, vip, wallet, transactions, claimedToday, tasksPerDay, remainingToday } = useApp()
  const recent = transactions.slice(0, 4)
  const progress = tasksPerDay
    ? Math.min(100, Math.round((claimedToday.length / tasksPerDay) * 100))
    : 0

  return (
    <div className="space-y-4 animate-rise">
      <section>
        <p className="text-xs text-slate-400">Bonjour, {user.name}</p>
      </section>

      <section className="theme-dark relative isolate overflow-hidden rounded-3xl border border-gold/30 bg-gradient-to-br from-[#173b5d] via-[#14243d] to-[#080e1b] p-5 shadow-xl shadow-black/25">
        <span className="pointer-events-none absolute -right-14 -top-20 h-52 w-52 rounded-full bg-gold/15 blur-3xl" />
        <span className="pointer-events-none absolute -bottom-20 -left-12 h-44 w-44 rounded-full bg-sky-400/10 blur-3xl" />
        <Icon
          name="wallet"
          size={116}
          className="pointer-events-none absolute -bottom-6 -right-5 text-white/[0.06]"
        />
        <div className="relative">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-300">
              Capital disponible
            </p>
            <Link to="/vip" className="chip border-gold/40 bg-ink-950/30 text-gold">
              <Icon name="crown" size={12} />
              {vip.name}
            </Link>
          </div>
          <p className="mt-3 text-4xl font-black tracking-tight text-white drop-shadow-sm">
            {formatAriary(wallet.balance)}
          </p>
          <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3">
            <span className="text-xs text-slate-300">Gains cumulés</span>
            <span className="text-sm font-bold text-emerald-300">
              {formatAriary(wallet.totalEarned)}
            </span>
          </div>
          <Link to="/taches" className="btn-primary mt-4 w-full py-2.5 text-xs shadow-lg shadow-gold/10">
            Ouvrir mes cadeaux
            <Icon name="chevron" size={15} />
          </Link>
        </div>
      </section>

      <section className="card">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white">Cadeaux du jour</h2>
            <p className="mt-1 text-xs text-slate-400">
              {claimedToday.length} / {tasksPerDay} ouverts
            </p>
          </div>
          <span className="text-xs font-semibold text-gold">{remainingToday} restants</span>
        </div>
        <div
          className="mt-3 h-2 overflow-hidden rounded-full bg-ink-800"
          role="progressbar"
          aria-label="Progression des cadeaux quotidiens"
          aria-valuenow={claimedToday.length}
          aria-valuemin={0}
          aria-valuemax={tasksPerDay}
        >
          <div
            className="h-full rounded-full bg-gold transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
        <Link to="/taches" className="btn-ghost mt-4 w-full py-2.5 text-xs">
          Voir mes cadeaux
          <Icon name="chevron" size={15} />
        </Link>
      </section>

      <section className="card">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Activité récente</h2>
          <Link to="/portefeuille" className="text-xs font-semibold text-gold">
            Historique
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="py-3 text-xs text-slate-400">Aucune activité pour le moment.</p>
        ) : (
          <div className="divide-y divide-line/60">
            {recent.map((entry) => (
              <div key={entry.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-slate-200">
                    {activityLabel(entry)}
                  </p>
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    {formatDate(entry.date)} · {entry.status}
                  </p>
                </div>
                <span
                  className={`shrink-0 text-xs font-semibold ${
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
