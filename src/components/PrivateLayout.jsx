import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useApp } from '../contexts/AppContext'
import { formatAriary } from '../lib/format'
import RoleToggle from './RoleToggle'
import Icon from './Icon'

const MENU_GROUPS = [
  {
    title: 'Gagner',
    items: [
      { to: '/tableau-de-bord', label: 'Tableau de bord', icon: 'home' },
      { to: '/taches', label: 'Tâches quotidiennes', icon: 'tasks' },
      { to: '/taches-bonus', label: 'Tâches bonus', icon: 'spark' },
      { to: '/vip', label: 'Abonnements VIP', icon: 'crown' },
    ],
  },
  {
    title: 'Compte',
    items: [
      { to: '/portefeuille', label: 'Portefeuille', icon: 'wallet' },
      { to: '/affiliation', label: 'Parrainage', icon: 'users' },
      { to: '/comptes-sociaux', label: 'Comptes sociaux', icon: 'link' },
      { to: '/profil', label: 'Profil', icon: 'user' },
    ],
  },
  {
    title: 'Aide',
    items: [{ to: '/faq', label: 'FAQ', icon: 'help' }],
  },
]

function initials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

function MenuList({ onNavigate }) {
  const { remainingToday } = useApp()

  return (
    <nav className="flex flex-col gap-4">
      {MENU_GROUPS.map((group) => (
        <div key={group.title}>
          <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            {group.title}
          </p>
          <div className="mt-1.5 flex flex-col gap-0.5">
            {group.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-1.5 text-sm transition ${
                    isActive
                      ? 'bg-gold font-semibold text-ink-950 shadow-lg shadow-gold/20'
                      : 'text-slate-300 hover:bg-ink-800 hover:text-white'
                  }`
                }
              >
                <Icon name={item.icon} size={16} />
                <span className="flex-1">{item.label}</span>
                {item.to === '/taches' && remainingToday > 0 && (
                  <span className="rounded-full bg-ink-950/20 px-1.5 py-0.5 text-[10px] font-bold">
                    {remainingToday}
                  </span>
                )}
              </NavLink>
            ))}
          </div>
        </div>
      ))}
    </nav>
  )
}

export default function PrivateLayout() {
  const { user, wallet, vip, logout } = useApp()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    setDrawerOpen(false)
  }, [location.pathname])

  function handleLogout() {
    logout()
    navigate('/connexion')
  }

  const isDashboard = location.pathname === '/tableau-de-bord'

  return (
    <div className="min-h-screen">
      {/* Sidebar visible sur ordinateur, le menu hamburger reste sur mobile. */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col overflow-y-auto border-r border-line bg-ink-900/80 px-3 py-4 backdrop-blur lg:flex">
        <div className="flex items-center gap-2.5 px-1">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold text-sm font-black text-ink-950">
            SC
          </span>
          <span className="flex flex-col text-[13px] font-black leading-tight tracking-[0.16em] text-white">
            <span>SMART</span>
            <span className="text-gold">CAPITAL</span>
          </span>
        </div>

        <div className="mt-3">
          <RoleToggle />
        </div>

        <div className="mt-4">
          <MenuList />
        </div>

        <div className="mt-auto pt-4">
          <div className="rounded-2xl border border-line bg-ink-800/60 p-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gold text-sm font-bold text-ink-950">
                {initials(user.name)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">{user.name}</p>
                <p className="truncate text-[11px] text-slate-400">
                  {vip.name} · {formatAriary(wallet.balance)}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Déconnexion"
                className="rounded-lg border border-line p-2 text-slate-400 transition hover:border-rose-500/40 hover:text-rose-400"
              >
                <Icon name="logout" size={15} />
              </button>
            </div>
          </div>
        </div>
      </aside>

      <header className="sticky top-0 z-30 border-b border-line/60 bg-ink-950/80 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-lg items-center justify-between px-4 py-3">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="rounded-xl border border-line bg-ink-900/70 p-2 text-slate-300 transition hover:border-gold/40 hover:text-gold"
            aria-label="Ouvrir le menu"
          >
            <Icon name="menu" size={20} />
          </button>

          <span className="text-sm font-black tracking-[0.22em] text-white">
            SMART <span className="text-gold">CAPITAL</span>
          </span>

          <NavLink to="/portefeuille" className="chip border-gold/30 text-gold">
            {formatAriary(wallet.balance)}
          </NavLink>
        </div>
      </header>

      <main className="lg:pl-60">
        <div
          className={`mx-auto w-full px-4 pb-14 pt-4 lg:px-6 lg:pt-6 ${
            isDashboard ? 'max-w-6xl' : 'max-w-3xl'
          }`}
        >
          <Outlet />
        </div>
      </main>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />

          <aside className="absolute left-0 top-0 flex h-full w-[82%] max-w-xs flex-col overflow-y-auto border-r border-line bg-ink-900 p-5 animate-rise">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black tracking-[0.22em] text-white">
                SMART <span className="text-gold">CAPITAL</span>
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg border border-line p-1.5 text-slate-400 hover:text-gold"
                aria-label="Fermer le menu"
              >
                <Icon name="close" size={16} />
              </button>
            </div>

            <div className="mt-5 rounded-2xl border border-line bg-ink-800/70 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gold text-sm font-bold text-ink-950">
                  {initials(user.name)}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">{user.name}</p>
                  <p className="truncate text-xs text-slate-400">{user.email}</p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <span className="chip border-gold/30 text-gold">
                  <Icon name="crown" size={12} />
                  {vip.name}
                </span>
                <span className="text-sm font-semibold text-money">
                  {formatAriary(wallet.balance)}
                </span>
              </div>
            </div>

            <div className="mt-4">
              <MenuList onNavigate={() => setDrawerOpen(false)} />
            </div>

            <div className="mt-auto pt-4">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-xl border border-rose-500/30 px-3 py-2.5 text-sm font-semibold text-rose-400 transition hover:bg-rose-500/10"
              >
                <Icon name="logout" size={17} />
                Déconnexion
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
