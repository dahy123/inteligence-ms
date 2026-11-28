import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useApp } from '../contexts/AppContext'
import { formatAriary } from '../lib/format'
import Icon from './Icon'
import Logo from './Logo'
import ThemeToggle from './ThemeToggle'
import WhatsAppFloatingLink from './WhatsAppFloatingLink'

const TABS = [
  { to: '/tableau-de-bord', label: 'Accueil', icon: 'home', end: true },
  { to: '/taches', label: 'Tâches', icon: 'tasks', end: true },
  { to: '/vip', label: 'VIP', icon: 'crown', end: true },
  { to: '/profil', label: 'Profil', icon: 'user', end: false },
]

export default function PrivateLayout() {
  const { wallet } = useApp()
  const location = useLocation()
  const navigate = useNavigate()

  const profileTabActive =
    location.pathname === '/profil' ||
    ['/portefeuille', '/affiliation', '/profil/mot-de-passe'].includes(location.pathname)

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-line/60 bg-ink-950/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-lg items-center justify-between px-4">
          <NavLink to="/tableau-de-bord" className="flex items-center gap-2 text-sm font-black tracking-[0.16em] text-white">
            <Logo size={28} />
            <span>SMART <span className="text-gold">CAPITAL</span></span>
          </NavLink>
          <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => navigate('/portefeuille')}
            className="chip border-gold/30 text-gold"
            aria-label={`Portefeuille : ${formatAriary(wallet.balance)}`}
          >
            <Icon name="wallet" size={13} />
            {formatAriary(wallet.balance)}
          </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-lg px-4 pb-28 pt-4">
        <Outlet />
      </main>

      <WhatsAppFloatingLink />

      <nav
        aria-label="Navigation principale"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ink-950/95 backdrop-blur"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="mx-auto grid h-16 max-w-lg grid-cols-4 px-2">
          {TABS.map((tab) => {
            const active =
              tab.to === '/profil' ? profileTabActive : location.pathname === tab.to
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.end}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-1 text-[10px] font-semibold transition ${
                  active ? 'text-gold' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Icon name={tab.icon} size={19} />
                <span>{tab.label}</span>
              </NavLink>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
