import { formatAriary } from '../lib/format'
import Icon from './Icon'

// Directions des particules quand le cadeau est validé.
const PARTICLES = [
  [-28, -20],
  [0, -32],
  [28, -20],
  [-32, 8],
  [32, 8],
  [0, 16],
]

export default function GiftBox({ task, opened, onOpen }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      disabled={opened}
      aria-label={opened ? 'Tâche déjà validée' : 'Ouvrir le cadeau'}
      className={`relative flex flex-col items-center gap-2 rounded-2xl border p-3 text-center transition ${
        opened
          ? 'border-money/40 bg-money/5'
          : 'gift-box border-gold/40 bg-gradient-to-b from-ink-800 to-ink-900 hover:border-gold active:scale-95'
      }`}
    >
      {opened &&
        PARTICLES.map(([x, y], index) => (
          <span
            key={index}
            className="particle"
            style={{
              '--tx': `${x}px`,
              '--ty': `${y}px`,
              animationDelay: `${index * 40}ms`,
            }}
          />
        ))}

      <span className={opened ? 'text-money animate-pop' : 'text-gold'}>
        <Icon name={opened ? 'check' : 'gift'} size={30} />
      </span>
      <span className="text-xs font-semibold">
        {opened ? `+${formatAriary(task.reward)}` : 'Cadeau'}
      </span>
      <span className="text-[10px] uppercase tracking-widest text-slate-400">
        {opened ? 'Validée' : 'À ouvrir'}
      </span>
    </button>
  )
}
