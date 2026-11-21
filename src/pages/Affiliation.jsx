import { useApp } from '../contexts/AppContext'
import Icon from '../components/Icon'

const STEPS = [
  {
    title: 'Partagez votre code',
    text: 'Envoyez votre code à vos amis sur WhatsApp, Facebook ou TikTok.',
  },
  {
    title: 'Votre filleul s’inscrit',
    text: 'Il crée son compte Smart Capital avec votre code.',
  },
  {
    title: 'Vous touchez 10 %',
    text: 'La commission est créditée à chaque gain de votre filleul.',
  },
]

export default function Affiliation() {
  const { referralCode, showToast } = useApp()

  function copyCode() {
    navigator.clipboard
      .writeText(referralCode)
      .then(() => showToast('Code d’affiliation copié.'))
      .catch(() => showToast('Impossible de copier le code.', 'error'))
  }

  return (
    <div className="space-y-6 animate-rise">
      <section>
        <h1 className="text-xl font-bold text-white">Programme d’affiliation</h1>
        <p className="mt-1 text-sm text-slate-400">
          Invitez vos contacts et touchez 10 % de leurs gains.
        </p>
      </section>

      <section className="relative overflow-hidden rounded-3xl border border-gold/25 bg-gradient-to-br from-ink-800 via-ink-900 to-ink-950 p-5">
        <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-gold/10 blur-2xl" />
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
          Votre code
        </p>
        <p className="mt-1 text-2xl font-black tracking-widest text-gold">{referralCode}</p>

        <button type="button" onClick={copyCode} className="btn-primary mt-4 w-full">
          <Icon name="copy" size={16} />
          Copier mon code
        </button>
      </section>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="card p-3">
          <p className="text-lg font-bold text-gold">10 %</p>
          <p className="text-[11px] text-slate-400">Commission</p>
        </div>
        <div className="card p-3">
          <p className="text-lg font-bold text-gold">0</p>
          <p className="text-[11px] text-slate-400">Filleuls</p>
        </div>
        <div className="card p-3">
          <p className="text-lg font-bold text-gold">7 j</p>
          <p className="text-[11px] text-slate-400">Prime promo</p>
        </div>
      </div>

      <section>
        <h2 className="section-title mb-3">Comment ça marche</h2>
        <div className="space-y-2">
          {STEPS.map((step, index) => (
            <div
              key={step.title}
              className="flex gap-3 rounded-2xl border border-line bg-ink-900/70 p-3"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold/15 text-xs font-bold text-gold">
                {index + 1}
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-100">{step.title}</p>
                <p className="text-xs text-slate-400">{step.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2 className="text-sm font-semibold text-white">Prime de lancement</h2>
        <p className="mt-1 text-xs text-slate-400">
          Pendant la première semaine de promotion, une prime est versée pour chaque filleul actif.
          Elle s’ajoute à la commission de 10 %.
        </p>
      </section>
    </div>
  )
}
