import { useRef, useState } from 'react'
import { useApp } from '../contexts/AppContext'
import { TASKS } from '../data/tasks'
import { formatAriary } from '../lib/format'
import GiftBox from '../components/GiftBox'
import Icon from '../components/Icon'

function chooseGiftIds(claimedToday, available) {
  const opened = TASKS.filter((task) => claimedToday.includes(task.id)).slice(0, 3)
  const unopened = available
    .filter((task) => !claimedToday.includes(task.id))
    .sort(() => Math.random() - 0.5)
    .slice(0, 3 - opened.length)
  return [...opened, ...unopened].map((task) => task.id)
}

export default function Tasks() {
  const { user, vip, claimedToday, remainingToday, tasksPerDay, claimTask, showToast } = useApp()
  const available = TASKS.filter((task) => task.minLevel <= user.vipLevel)
  const [giftIds] = useState(() => chooseGiftIds(claimedToday, available))
  const gifts = giftIds.map((id) => TASKS.find((task) => task.id === id)).filter(Boolean)
  const [currentIndex, setCurrentIndex] = useState(() => {
    const firstUnopened = gifts.findIndex((task) => !claimedToday.includes(task.id))
    return firstUnopened === -1 ? Math.max(0, gifts.length - 1) : firstUnopened
  })
  const [openingGiftId, setOpeningGiftId] = useState(null)
  const [validatingGiftId, setValidatingGiftId] = useState(null)
  const claimingGiftId = useRef(null)
  const currentGift = gifts[currentIndex]
  const opened = currentGift ? claimedToday.includes(currentGift.id) : false
  const opening = currentGift?.id === openingGiftId
  const validating = currentGift?.id === validatingGiftId
  const completedToday = Math.min(claimedToday.length, tasksPerDay)

  async function claimOpenedGift(task) {
    if (claimingGiftId.current === task.id) return
    claimingGiftId.current = task.id
    setValidatingGiftId(task.id)
    try {
      const result = await claimTask(task)
      if (!result.ok) {
        showToast(result.error, 'error')
        return
      }
      showToast(`+${formatAriary(task.reward)} crédités sur votre capital.`)
    } finally {
      claimingGiftId.current = null
      setValidatingGiftId(null)
      setOpeningGiftId(null)
    }
  }

  function continueToNextGift() {
    if (currentIndex < gifts.length - 1) setCurrentIndex((index) => index + 1)
  }

  return (
    <div className="space-y-4 pb-2 animate-rise">
      <section className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold">
            Rituel quotidien
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-white">
            Cadeaux du jour
          </h1>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/25 bg-gold/10 px-3 py-1.5 text-xs font-semibold text-gold">
          <Icon name="crown" size={13} />
          {vip.name}
        </span>
      </section>

      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-ink-800 via-ink-900 to-ink-950 p-4 shadow-lg">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-14 h-40 w-40 rounded-full bg-gold/10 blur-3xl"
        />
        <div className="relative">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-gold/20 bg-gold/10 text-gold">
              <Icon name="gift" size={23} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white">
                {remainingToday > 0 ? 'Vos cadeaux vous attendent' : 'Rituel terminé'}
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                {remainingToday > 0
                  ? `Encore ${remainingToday} cadeau${remainingToday > 1 ? 'x' : ''} à ouvrir aujourd’hui.`
                  : 'Vous avez ouvert vos cadeaux du jour. Revenez demain.'}
              </p>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between text-[11px]">
            <span className="font-semibold uppercase tracking-[0.14em] text-slate-400">
              Progression
            </span>
            <span className="font-bold text-white">
              {completedToday} <span className="font-medium text-slate-500">/ {tasksPerDay}</span>
            </span>
          </div>
          <div
            className="mt-2 flex gap-2"
            role="progressbar"
            aria-label="Progression des cadeaux quotidiens"
            aria-valuemin={0}
            aria-valuemax={tasksPerDay}
            aria-valuenow={completedToday}
          >
            {gifts.map((task, index) => (
              <span
                key={task.id}
                aria-hidden="true"
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  claimedToday.includes(task.id)
                    ? 'bg-money'
                    : index === currentIndex
                      ? 'bg-gold'
                      : 'bg-ink-700'
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      <section aria-label="Cadeau quotidien" className="space-y-3">
        {currentGift && (
          <>
            <div className="flex items-end justify-between px-1">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
                  Votre surprise
                </p>
                <h2 className="mt-1 text-base font-bold text-white">
                  Cadeau {currentIndex + 1}{' '}
                  <span className="ml-1.5 text-xs font-medium text-slate-500">
                    sur {gifts.length}
                  </span>
                </h2>
              </div>
              <span className="text-xs font-semibold text-gold">
                {opened ? 'Validé' : validating ? 'Vérification…' : 'À découvrir'}
              </span>
            </div>
            <GiftBox
              key={currentGift.id}
              task={currentGift}
              opened={opened}
              opening={opening}
              validating={validating}
              onOpen={() => {
                if (!opened && !openingGiftId && !validatingGiftId) {
                  setOpeningGiftId(currentGift.id)
                }
              }}
              onAnimationEnd={() => claimOpenedGift(currentGift)}
            />
            {opened && currentIndex < gifts.length - 1 && (
              <button
                type="button"
                onClick={continueToNextGift}
                className="btn-primary w-full justify-between"
              >
                <span>Découvrir le cadeau suivant</span>
                <Icon name="chevron" size={15} />
              </button>
            )}
          </>
        )}
        {!currentGift && (
          <div className="rounded-3xl border border-line bg-ink-900/70 p-6 text-center">
            <p className="text-sm font-semibold text-white">Aucun cadeau disponible</p>
            <p className="mt-1 text-xs text-slate-400">
              Revenez plus tard pour découvrir vos récompenses.
            </p>
          </div>
        )}
      </section>

      <p className="text-center text-[11px] leading-relaxed text-slate-500">
        Chaque ouverture dure environ 5 secondes. Votre gain est ajouté au capital après validation.
      </p>
    </div>
  )
}
