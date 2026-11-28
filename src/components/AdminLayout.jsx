import { useCallback, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useApp } from '../contexts/AppContext'
import Icon from './Icon'
import Logo from './Logo'
import ThemeToggle from './ThemeToggle'

const MENU = [
  { to: '/admin', label: 'Tableau de bord', short: 'Accueil', icon: 'home', end: true },
  { to: '/admin/recharges', label: 'Recharges', short: 'Recharges', icon: 'down', badge: 'recharge' },
  { to: '/admin/retraits', label: 'Retraits', short: 'Retraits', icon: 'up', badge: 'retrait' },
  { to: '/admin/utilisateurs', label: 'Utilisateurs', short: 'Membres', icon: 'users' },
  { to: '/admin/numeros-marchands', label: 'Numéros marchands', short: 'Numéros', icon: 'wallet' },
]

function Badge({ count }) {
  if (!count) return null
  return (
    <span className="min-w-5 rounded-full bg-rose-500 px-1.5 text-center text-[11px] font-bold leading-5 text-white">
      {count}
    </span>
  )
}

export default function AdminLayout() {
  const { user, apiRequest, logout } = useApp()
  const navigate = useNavigate()
  const [summary, setSummary] = useState(null)

  const refreshSummary = useCallback(async () => {
    try {
      setSummary(await apiRequest('/api/admin/summary'))
    } catch {
      // Badges are a convenience: a failed refresh leaves the previous counts.
    }
    // apiRequest is recreated on each provider render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    refreshSummary()
    const timer = setInterval(refreshSummary, 60000)
    return () => clearInterval(timer)
  }, [refreshSummary])

  async function handleLogout() {
    await logout()
    navigate('/connexion')
  }

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
      isActive ? 'bg-gold text-ink-950' : 'text-slate-300 hover:bg-ink-800 hover:text-white'
    }`

  return (
    <div className="min-h-screen lg:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-line bg-ink-900/80 p-4 lg:flex">
        <div className="px-2 py-3">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-2 text-sm font-black tracking-[0.16em] text-white">
              <Logo size={28} />
              <span>SMART <span className="text-gold">CAPITAL</span></span>
            </p>
            <ThemeToggle />
          </div>
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-money">
            Administration
          </p>
        </div>
        <nav aria-label="Menu admin" className="mt-6 space-y-1">
          {MENU.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
              <Icon name={item.icon} size={17} />
              <span className="flex-1">{item.label}</span>
              {item.badge && <Badge count={summary?.[item.badge]?.count} />}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto space-y-1 border-t border-line pt-4">
          <p className="truncate px-3 pb-2 text-xs text-slate-500">{user.email || user.phone}</p>
          <NavLink to="/admin/mot-de-passe" className={linkClass}>
            <Icon name="lock" size={17} />
            Mot de passe
          </NavLink>
          <Link
            to="/tableau-de-bord"
            className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-400 transition hover:bg-ink-800 hover:text-white"
          >
            <Icon name="user" size={17} />
            Retour à l’application
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-rose-400 transition hover:bg-ink-800"
          >
            <Icon name="logout" size={17} />
            Déconnexion
          </button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        {/* Mobile header */}
        <header className="sticky top-0 z-30 border-b border-line/60 bg-ink-950/90 backdrop-blur lg:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <p className="flex items-center gap-2 text-sm font-black tracking-[0.16em] text-white">
              <Logo size={28} />
              <span>SMART <span className="text-gold">ADMIN</span></span>
            </p>
            <div className="flex items-center gap-1">
              <ThemeToggle className="mr-1" />
              <Link to="/admin/mot-de-passe" className="chip" aria-label="Changer le mot de passe">
                <Icon name="lock" size={13} />
              </Link>
              <Link to="/tableau-de-bord" className="chip" aria-label="Retour à l’application">
                <Icon name="user" size={13} />
                App
              </Link>
              <button type="button" onClick={handleLogout} className="chip text-rose-400" aria-label="Déconnexion">
                <Icon name="logout" size={13} />
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-5 lg:px-8 lg:pb-10 lg:pt-8">
          <Outlet context={{ summary, refreshSummary }} />
        </main>

        {/* Mobile bottom navigation */}
        <nav
          aria-label="Menu admin"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ink-950/95 backdrop-blur lg:hidden"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div className="grid h-16 grid-cols-5 px-1">
            {MENU.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition ${
                    isActive ? 'text-gold' : 'text-slate-400'
                  }`
                }
              >
                <Icon name={item.icon} size={20} />
                {item.short}
                {item.badge && summary?.[item.badge]?.count > 0 && (
                  <span className="absolute right-[calc(50%-22px)] top-2">
                    <Badge count={summary[item.badge].count} />
                  </span>
                )}
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
    </div>
  )
}
