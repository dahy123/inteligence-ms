import { Link } from 'react-router-dom'
import { useApp } from '../contexts/AppContext'
import { formatAriary } from '../lib/format'
import Icon from './Icon'

export default function CapitalCard() {
  const { wallet } = useApp()

  return (
    <div className="relative overflow-hidden rounded-3xl border border-gold/25 bg-gradient-to-br from-ink-800 via-ink-900 to-ink-950 p-5">
      <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-gold/10 blur-2xl" />

      <div className="flex items-center justify-between">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
          Capital disponible
        </p>
        <span className="chip border-gold/30 text-gold">
          <Icon name="wallet" size={12} />
          Portefeuille
        </span>
      </div>

      <p className="mt-2 text-3xl font-bold text-white">{formatAriary(wallet.balance)}</p>

      <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-xl bg-ink-950/60 p-3">
          <p className="text-slate-400">Gains totaux</p>
          <p className="mt-1 font-semibold text-money">{formatAriary(wallet.totalEarned)}</p>
        </div>
        <div className="rounded-xl bg-ink-950/60 p-3">
          <p className="text-slate-400">Retirés</p>
          <p className="mt-1 font-semibold text-slate-200">{formatAriary(wallet.totalWithdrawn)}</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <Link to="/portefeuille" className="btn-primary">
          <Icon name="down" size={16} />
          Recharger
        </Link>
        <Link to="/portefeuille" className="btn-ghost">
          <Icon name="up" size={16} />
          Retirer
        </Link>
      </div>
    </div>
  )
}
