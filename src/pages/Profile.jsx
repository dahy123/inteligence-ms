import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../contexts/AppContext'
import { daysLeft, formatAriary, formatDate } from '../lib/format'
import Icon from '../components/Icon'
import OperatorLogo from '../components/OperatorLogo'

function initials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

export default function Profile() {
  const { user, wallet, vip, logout } = useApp()
  const navigate = useNavigate()
  const expiry = daysLeft(user.vipExpiresAt)

  function handleLogout() {
    logout()
    navigate('/connexion')
  }

  return (
    <div className="space-y-6 animate-rise">
      <section className="card flex flex-col items-center py-6 text-center">
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gold text-2xl font-bold text-ink-950">
          {initials(user.name)}
        </div>
        <h1 className="mt-4 text-lg font-bold text-white">{user.name}</h1>
        <p className="text-sm text-slate-400">{user.email || user.phone}</p>
        <div className="mt-3 flex gap-2">
          <span className="chip border-gold/30 text-gold">
            <Icon name="crown" size={12} />
            {vip.name}
          </span>
          <span className="chip">{formatAriary(wallet.balance)}</span>
        </div>
        {user.vipLevel > 0 && expiry > 0 && (
          <p className="mt-2 text-xs text-slate-500">VIP actif encore {expiry} jour(s)</p>
        )}
      </section>

      <section className="divide-y divide-line/60 rounded-2xl border border-line bg-ink-900/70">
        <div className="flex items-center justify-between p-4 text-sm">
          <span className="text-slate-400">Téléphone</span>
          <span className="text-slate-200">{user.phone}</span>
        </div>
        <div className="flex items-center justify-between p-4 text-sm">
          <span className="text-slate-400">Membre depuis</span>
          <span className="text-slate-200">{formatDate(user.joinedAt)}</span>
        </div>
        <div className="flex items-center justify-between p-4 text-sm">
          <span className="text-slate-400">Gains totaux</span>
          <span className="text-money">{formatAriary(wallet.totalEarned)}</span>
        </div>
      </section>

      <Link
        to="/affiliation"
        className="flex items-center gap-3 rounded-2xl border border-line bg-ink-900/70 p-3 transition hover:border-gold/40"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-800 text-gold">
          <Icon name="users" size={18} />
        </span>
        <div className="flex-1">
          <p className="text-sm font-semibold text-slate-100">Programme d’affiliation</p>
          <p className="text-xs text-slate-400">Inviter un nouveau membre</p>
        </div>
        <Icon name="chevron" size={16} className="text-slate-500" />
      </Link>

      <Link
        to="/portefeuille"
        className="flex items-center gap-3 rounded-2xl border border-gold/25 bg-gold/5 p-3 transition hover:border-gold/50"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold/10 text-gold">
          <Icon name="wallet" size={18} />
        </span>
        <div className="flex-1">
          <p className="text-sm font-semibold text-slate-100">Portefeuille et paiements</p>
          <div
            role="img"
            aria-label="YAS / MVola, Orange Money et Airtel Money"
            className="mt-1 flex items-center gap-1.5"
          >
            <OperatorLogo id="mvola" size={22} />
            <OperatorLogo id="orange" size={22} />
            <OperatorLogo id="airtel" size={22} />
          </div>
        </div>
        <Icon name="chevron" size={16} className="text-slate-500" />
      </Link>

      <Link
        to="/profil/mot-de-passe"
        className="flex items-center gap-3 rounded-2xl border border-line bg-ink-900/70 p-3 transition hover:border-gold/40"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-800 text-gold">
          <Icon name="lock" size={18} />
        </span>
        <div className="flex-1">
          <p className="text-sm font-semibold text-slate-100">Mot de passe</p>
          <p className="text-xs text-slate-400">Changer votre mot de passe</p>
        </div>
        <Icon name="chevron" size={16} className="text-slate-500" />
      </Link>

      {user.role === 'admin' && (
        <Link
          to="/admin"
          className="flex items-center gap-3 rounded-2xl border border-money/25 bg-money/5 p-3 transition hover:border-money/50"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-money/10 text-money">
            <Icon name="lock" size={18} />
          </span>
          <div className="flex-1">
            <p className="text-sm font-semibold text-slate-100">Espace admin</p>
            <p className="text-xs text-slate-400">Valider les recharges et les retraits</p>
          </div>
          <Icon name="chevron" size={16} className="text-slate-500" />
        </Link>
      )}

      <button type="button" onClick={handleLogout} className="btn-ghost w-full text-rose-400">
        <Icon name="logout" size={16} />
        Déconnexion
      </button>
    </div>
  )
}
