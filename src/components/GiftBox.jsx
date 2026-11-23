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

export default function GiftBox({
  task,
  opened,
  opening,
  validating,
  onOpen,
  onAnimationEnd,
}) {
  const label = opening
    ? 'Ouverture du cadeau en cours'
    : validating
      ? 'Vérification du gain en cours'
      : opened
        ? `Cadeau ouvert : ${formatAriary(task.reward)}`
        : 'Ouvrir le cadeau'

  return (
    <button
      type="button"
      onClick={onOpen}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && opening) onAnimationEnd()
      }}
      disabled={opened || opening || validating}
      aria-label={label}
      aria-busy={opening || validating}
      className={`relative isolate flex min-h-64 w-full flex-col items-center justify-center gap-3 overflow-hidden rounded-3xl border p-6 text-center shadow-lg transition ${
        opened
          ? 'border-money/30 bg-gradient-to-br from-ink-800 to-ink-900'
          : opening
            ? 'gift-opening border-gold bg-gradient-to-br from-ink-800 via-ink-900 to-ink-950'
            : validating
              ? 'border-gold/50 bg-gradient-to-br from-ink-800 via-ink-900 to-ink-950'
              : 'gift-box border-white/10 bg-gradient-to-br from-ink-800 via-ink-900 to-ink-950 hover:border-gold/50 active:scale-[0.99]'
      }`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-gold/10 blur-3xl"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 -left-12 h-36 w-36 rounded-full bg-money/5 blur-3xl"
      />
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

      <span
        className={`relative flex h-20 w-20 items-center justify-center rounded-[1.75rem] border ${
          opened
            ? 'border-money/25 bg-money/10'
            : 'border-gold/20 bg-gradient-to-br from-gold/15 to-gold/5 shadow-[0_12px_36px_rgba(246,196,83,0.08)]'
        }`}
      >
        <span
          className={`${
            opened ? 'text-money animate-pop' : validating ? 'text-gold' : 'gift-idle text-gold'
          }`}
        >
          <Icon
            name={opened ? 'check' : validating ? 'spark' : 'gift'}
            size={42}
            className={validating ? 'gift-validating' : ''}
          />
        </span>
      </span>
      <span className="relative text-lg font-bold text-white">
        {opening
          ? 'Le cadeau s’ouvre…'
          : validating
            ? 'Vérification du gain…'
            : opened
              ? `+${formatAriary(task.reward)}`
              : 'Votre cadeau vous attend'}
      </span>
      <span className="relative text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
        {opened
          ? 'Gain crédité sur votre capital'
          : validating
            ? 'Un instant'
            : opening
              ? 'Patientez'
              : 'Touchez pour ouvrir'}
      </span>
      {opening && (
        <span
          className="relative mt-2 h-1.5 w-full overflow-hidden rounded-full bg-ink-950"
          role="progressbar"
          aria-label="Animation d’ouverture du cadeau"
        >
          <span className="gift-opening-progress block h-full rounded-full bg-gold" />
        </span>
      )}
    </button>
  )
}
