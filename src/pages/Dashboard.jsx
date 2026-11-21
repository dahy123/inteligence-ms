import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp, WITHDRAW_MIN } from '../contexts/AppContext'
import { formatAriary, formatDate } from '../lib/format'
import RoleToggle from '../components/RoleToggle'
import NetworkBadge, { NETWORKS } from '../components/NetworkBadge'
import Icon from '../components/Icon'

const TRANSACTION_ICONS = {
  recharge: 'down',
  retrait: 'up',
  tache: 'check',
  bonus: 'spark',
  vip: 'crown',
  campagne: 'megaphone',
  affiliation: 'users',
}

function isSameDay(isoDate, day) {
  return new Date(isoDate).toDateString() === day.toDateString()
}

// Gains jour par jour sur la période choisie.
function buildSeries(transactions, days) {
  const series = []
  const today = new Date()

  for (let index = days - 1; index >= 0; index -= 1) {
    const date = new Date(today)
    date.setDate(today.getDate() - index)
    const total = transactions
      .filter((entry) => entry.amount > 0 && isSameDay(entry.date, date))
      .reduce((sum, entry) => sum + entry.amount, 0)
    series.push({ date, total })
  }

  return series
}

export default function Dashboard() {
  const {
    user,
    vip,
    wallet,
    transactions,
    claimedToday,
    tasksPerDay,
    availableTasks,
    campaigns,
    bonusClaims,
  } = useApp()
  const [range, setRange] = useState(7)
  const [newsOpen, setNewsOpen] = useState(true)

  const series = buildSeries(transactions, range)
  const maxTotal = Math.max(...series.map((point) => point.total), 1)
  const chartPoints = series.map((point, index) => ({
    x: series.length === 1 ? 150 : (index / (series.length - 1)) * 300,
    y: 100 - (point.total / maxTotal) * 80,
  }))
  const polyline = chartPoints.map((point) => `${point.x},${point.y}`).join(' ')
  const area = `M0,110 ${polyline} L300,110 Z`

  const periodTotal = series.reduce((sum, point) => sum + point.total, 0)
  const periodStart = new Date(series[0].date.toDateString())
  const periodTasks = transactions.filter(
    (entry) =>
      (entry.type === 'tache' || entry.type === 'bonus') && new Date(entry.date) >= periodStart,
  ).length

  const todayEarned = transactions
    .filter((entry) => entry.amount > 0 && isSameDay(entry.date, new Date()))
    .reduce((sum, entry) => sum + entry.amount, 0)
  const pendingEntries = transactions.filter((entry) => entry.status === 'En attente')
  const pendingTotal = pendingEntries.reduce((sum, entry) => sum + Math.abs(entry.amount), 0)
  const withdrawCount = transactions.filter((entry) => entry.type === 'retrait').length

  const withdrawProgress = Math.min(100, Math.round((wallet.balance / WITHDRAW_MIN) * 100))
  const missingForWithdraw = Math.max(0, WITHDRAW_MIN - wallet.balance)

  const networkCounts = Object.keys(NETWORKS).map((network) => {
    const daily = availableTasks.filter(
      (task) => task.network === network && !claimedToday.includes(task.id),
    ).length
    const bonus = campaigns.filter(
      (campaign) =>
        campaign.network === network &&
        !bonusClaims.includes(campaign.id) &&
        campaign.progress < campaign.quantity &&
        campaign.createdBy !== user.email,
    ).length
    return { network, count: daily + bonus }
  })
  const activeNetworks = networkCounts.filter((item) => item.count > 0).length

  const recent = transactions.slice(0, 5)

  return (
    <div className="space-y-3 animate-rise lg:space-y-4">
      <section className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">
            {user.mode === 'advertiser' ? 'Annonceur' : 'Travailleur'}
          </p>
          <h1 className="mt-1 text-2xl font-bold text-white">Tableau de bord</h1>
        </div>
        <Link to="/faq" className="btn-ghost px-3 py-2 text-xs">
          <Icon name="help" size={15} />
          Comment fonctionne cette page
        </Link>
      </section>

      <div className="lg:hidden">
        <RoleToggle />
      </div>

      {newsOpen && (
        <section className="flex items-center gap-3 rounded-2xl border border-gold/25 bg-gold/5 px-4 py-3">
          <span className="chip shrink-0 border-gold/40 text-gold">Actualités</span>
          <p className="min-w-0 flex-1 truncate text-sm text-slate-300">
            Chers utilisateurs, les tâches bonus des réseaux sociaux sont disponibles.
          </p>
          <Link to="/taches-bonus" className="shrink-0 text-xs font-semibold text-gold">
            Lire
          </Link>
          <button
            type="button"
            onClick={() => setNewsOpen(false)}
            aria-label="Fermer l’annonce"
            className="shrink-0 text-slate-500 hover:text-white"
          >
            <Icon name="close" size={16} />
          </button>
        </section>
      )}

      <section className="relative overflow-hidden rounded-3xl border border-gold/20 bg-gradient-to-br from-ink-800 via-ink-900 to-ink-950 p-4 lg:p-5">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-gold/10 blur-3xl" />

        <div className="relative grid gap-4 lg:grid-cols-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                Solde
              </p>
              <span className="chip border-gold/30 text-gold">
                <Icon name="crown" size={12} />
                {vip.name}
              </span>
              <span className="chip">
                {claimedToday.length}/{tasksPerDay} tâches aujourd’hui
              </span>
            </div>

            <p className="mt-2 text-4xl font-bold text-white">{formatAriary(wallet.balance)}</p>

            <div className="mt-4">
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>Retrait possible dès {formatAriary(WITHDRAW_MIN)}</span>
                <span>
                  {missingForWithdraw > 0
                    ? `encore ${formatAriary(missingForWithdraw)}`
                    : 'Disponible'}
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-950/80">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-gold-deep to-gold transition-all"
                  style={{ width: `${withdrawProgress}%` }}
                />
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <Link to="/taches" className="btn-primary py-2.5">
                Trouver des tâches
                <Icon name="chevron" size={15} />
              </Link>
              <Link to="/faq" className="btn-ghost py-2.5">
                Comment ça marche
              </Link>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-xl bg-ink-950/60 p-3">
                <p className="text-slate-400">Aujourd’hui</p>
                <p className="mt-1 font-semibold text-white">{formatAriary(todayEarned)}</p>
                <p className="text-[10px] text-slate-500">{claimedToday.length} tâche(s)</p>
              </div>
              <div className="rounded-xl bg-ink-950/60 p-3">
                <p className="text-slate-400">En vérification</p>
                <p className="mt-1 font-semibold text-white">{formatAriary(pendingTotal)}</p>
                <p className="text-[10px] text-slate-500">
                  {pendingEntries.length} en attente
                </p>
              </div>
              <div className="rounded-xl bg-ink-950/60 p-3">
                <p className="text-slate-400">Versé</p>
                <p className="mt-1 font-semibold text-white">
                  {formatAriary(wallet.totalWithdrawn)}
                </p>
                <p className="text-[10px] text-slate-500">{withdrawCount} retrait(s)</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-ink-950/50 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="section-title">
                  {range === 7 ? '7 derniers jours' : '30 derniers jours'}
                </p>
                <p className="mt-1 text-xl font-bold text-white">+{formatAriary(periodTotal)}</p>
                <p className="text-[11px] text-slate-500">{periodTasks} tâche(s)</p>
              </div>
              <div className="flex gap-0.5 rounded-lg border border-line p-0.5 text-[11px]">
                {[7, 30].map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setRange(days)}
                    className={`rounded-md px-2 py-1 transition ${
                      range === days
                        ? 'bg-gold font-semibold text-ink-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {days} jours
                  </button>
                ))}
              </div>
            </div>

            <svg viewBox="0 0 300 110" preserveAspectRatio="none" className="mt-3 h-32 w-full">
              {[20, 50, 80].map((y) => (
                <line key={y} x1="0" y1={y} x2="300" y2={y} stroke="#1d2c47" strokeWidth="1" />
              ))}
              <path d={area} fill="rgba(246, 196, 83, 0.12)" />
              <polyline
                points={polyline}
                fill="none"
                stroke="var(--color-gold)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {chartPoints.map((point, index) =>
                series[index].total > 0 ? (
                  <circle key={index} cx={point.x} cy={point.y} r="2.5" fill="var(--color-gold)" />
                ) : null,
              )}
            </svg>

            <div className="mt-1 flex justify-between text-[10px] text-slate-500">
              {series.map((point, index) => (
                <span
                  key={index}
                  className={range === 30 && index % 6 !== 0 ? 'opacity-0' : ''}
                >
                  {point.date.toLocaleDateString('fr-FR', { weekday: 'short' })}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-3 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">Disponible maintenant</h2>
              <p className="mt-1 text-xs text-slate-400">
                {availableTasks.length} tâche(s) pour vous sur {activeNetworks} réseau(x)
              </p>
            </div>
            <Link to="/taches" className="text-xs font-semibold text-gold hover:text-gold-soft">
              Toutes les tâches
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {networkCounts.map(({ network, count }) => (
              <Link
                key={network}
                to="/taches"
                className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-ink-950/40 p-4 text-center transition hover:border-gold/40"
              >
                <NetworkBadge network={network} size={44} />
                <p className="text-sm font-semibold text-slate-100">{NETWORKS[network].label}</p>
                <p className="text-[11px] text-slate-400">{count} tâche(s)</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-white">Tâches récentes</h2>
              <p className="mt-1 text-xs text-slate-400">Payées après vérification</p>
            </div>
            <Link
              to="/portefeuille"
              className="text-xs font-semibold text-gold hover:text-gold-soft"
            >
              Historique
            </Link>
          </div>

          {recent.length === 0 ? (
            <p className="mt-4 text-sm text-slate-400">Aucune activité pour le moment.</p>
          ) : (
            <div className="mt-2 divide-y divide-line/60">
              {recent.map((entry) => (
                <div key={entry.id} className="flex items-center gap-3 py-2.5">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      entry.amount >= 0
                        ? 'bg-money/10 text-money'
                        : 'bg-rose-500/10 text-rose-400'
                    }`}
                  >
                    <Icon name={TRANSACTION_ICONS[entry.type] || 'wallet'} size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-slate-200">{entry.label}</p>
                    <p className="text-[10px] text-slate-500">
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
    </div>
  )
}
