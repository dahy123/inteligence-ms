import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../contexts/AppContext'
import { daysLeft, formatAriary, formatDate } from '../lib/format'
import Icon from '../components/Icon'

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
        <p className="text-sm text-slate-400">{user.email}</p>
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

      <section className="space-y-2">
        <Link
          to="/comptes-sociaux"
          className="flex items-center gap-3 rounded-2xl border border-line bg-ink-900/70 p-3 transition hover:border-gold/40"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-800 text-gold">
            <Icon name="link" size={18} />
          </span>
          <div className="flex-1">
            <p className="text-sm font-semibold text-slate-100">Comptes sociaux</p>
            <p className="text-xs text-slate-400">Lier ou délier vos profils</p>
          </div>
          <Icon name="chevron" size={16} className="text-slate-500" />
        </Link>

        <Link
          to="/faq"
          className="flex items-center gap-3 rounded-2xl border border-line bg-ink-900/70 p-3 transition hover:border-gold/40"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-800 text-gold">
            <Icon name="help" size={18} />
          </span>
          <div className="flex-1">
            <p className="text-sm font-semibold text-slate-100">Aide et FAQ</p>
            <p className="text-xs text-slate-400">Questions fréquentes</p>
          </div>
          <Icon name="chevron" size={16} className="text-slate-500" />
        </Link>
      </section>

      <button type="button" onClick={handleLogout} className="btn-ghost w-full text-rose-400">
        <Icon name="logout" size={16} />
        Déconnexion
      </button>
    </div>
  )
}
