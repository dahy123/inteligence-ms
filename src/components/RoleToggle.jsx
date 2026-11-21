import { useApp } from '../contexts/AppContext'
import Icon from './Icon'

const MODES = [
  { value: 'worker', label: 'Travailleur', icon: 'tasks' },
  { value: 'advertiser', label: 'Annonceur', icon: 'megaphone' },
]

export default function RoleToggle() {
  const { user, setMode, showToast } = useApp()

  function changeMode(mode) {
    if (mode === user.mode) return
    setMode(mode)
    const label = MODES.find((item) => item.value === mode).label
    showToast(`Mode ${label.toLowerCase()} activé.`)
  }

  return (
    <div className="grid grid-cols-2 gap-1 rounded-2xl border border-line bg-ink-900/80 p-1">
      {MODES.map((mode) => {
        const active = user.mode === mode.value
        return (
          <button
            key={mode.value}
            type="button"
            onClick={() => changeMode(mode.value)}
            className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
              active
                ? 'bg-gold text-ink-950 shadow-lg shadow-gold/20'
                : 'text-slate-300 hover:text-gold'
            }`}
          >
            <Icon name={mode.icon} size={16} />
            {mode.label}
          </button>
        )
      })}
    </div>
  )
}
