import { useTheme } from '../lib/theme'
import Icon from './Icon'

export default function ThemeToggle({ className = '' }) {
  const [theme, toggleTheme] = useTheme()
  const nextLabel = theme === 'light' ? 'Passer en mode sombre' : 'Passer en mode clair'
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-ink-800/60 text-slate-300 transition hover:border-gold/40 hover:text-gold ${className}`}
      aria-label={nextLabel}
      title={nextLabel}
    >
      <Icon name={theme === 'light' ? 'moon' : 'sun'} size={15} />
    </button>
  )
}
