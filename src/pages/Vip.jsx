import { useState } from 'react'
import { useApp } from '../contexts/AppContext'
import {
  MAX_AVAILABLE_VIP_LEVEL,
  UPGRADE_REFUND_RATE,
  VIP_DURATION_DAYS,
  VIP_LEVELS,
} from '../data/vipLevels'
import { TASKS } from '../data/tasks'
import { formatAriary } from '../lib/format'
import Modal from '../components/Modal'
import Icon from '../components/Icon'

// Couleur de l'en-tête de carte selon le niveau (classes écrites en entier pour Tailwind).
const CARD_THEMES = [
  'from-ink-700 via-ink-800 to-ink-900',
  'from-money/25 via-ink-800 to-ink-900',
  'from-money/35 via-ink-800 to-ink-900',
  'from-gold/20 via-ink-800 to-ink-900',
  'from-gold/30 via-ink-800 to-ink-900',
  'from-gold-deep/50 via-ink-800 to-ink-900',
  'from-gold-deep/70 via-gold/20 to-ink-900',
]

// Meilleure récompense accessible à un niveau donné.
function bestReward(level) {
  return Math.max(...TASKS.filter((task) => task.minLevel <= level).map((task) => task.reward))
}

export default function Vip() {
  const { user, wallet, buyVip, showToast } = useApp()
  const [target, setTarget] = useState(null)

  const current = VIP_LEVELS.find((level) => level.level === user.vipLevel)
  const paidLevels = VIP_LEVELS.filter((level) => level.level > 0)
  const refund = user.vipLevel > 0 ? Math.round(current.price * UPGRADE_REFUND_RATE) : 0
  const netCost = target ? target.price - refund : 0
  const insufficient = netCost > wallet.balance

  function openTarget(level) {
    if (level.level <= user.vipLevel) return
    setTarget(level)
  }

  async function confirmPurchase() {
    const result = await buyVip(target.level)
    if (!result.ok) {
      showToast(result.error, 'error')
      return
    }
    showToast(`${target.name} activé pour ${VIP_DURATION_DAYS} jours.`)
    setTarget(null)
  }

  return (
    <div className="space-y-4 animate-rise">
      <section>
        <h1 className="text-xl font-bold text-white">Abonnements VIP</h1>
        <p className="mt-1 text-sm text-slate-400">
          Valable {VIP_DURATION_DAYS} jours. En cas d’amélioration, 50 % du niveau précédent est
          remboursé.
        </p>
      </section>

      <div className="grid gap-3 md:grid-cols-2">
        {paidLevels.map((level, index) => {
          const isCurrent = level.level === user.vipLevel
          const isLower = level.level < user.vipLevel
          const isUnavailable = level.level > MAX_AVAILABLE_VIP_LEVEL
          const maxReward = bestReward(level.level)
          // Nombre impair de cartes : la dernière prend toute la ligne sur desktop.
          const isLastAlone = paidLevels.length % 2 === 1 && index === paidLevels.length - 1

          return (
            <article
              key={level.level}
              className={`relative flex flex-col overflow-hidden rounded-3xl border transition ${
                isLastAlone ? 'md:col-span-2' : ''
              } ${
                isUnavailable
                  ? 'border-line/60'
                  : isCurrent
                  ? 'border-gold shadow-lg shadow-gold/15'
                  : isLower
                    ? 'border-line/60 opacity-50'
                    : 'border-line hover:border-gold/50'
              } bg-ink-900/70`}
            >
              <div className={isUnavailable ? 'pointer-events-none select-none blur-sm' : ''}>
              {/* En-tête façon carte de membre */}
              <div className={`relative overflow-hidden bg-gradient-to-br p-4 ${CARD_THEMES[level.level]}`}>
                <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full border border-white/10" />
                <div className="pointer-events-none absolute -right-2 -top-4 h-20 w-20 rounded-full border border-white/10" />

                <div className="relative flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-300">
                    Smart Capital
                  </span>
                  {isCurrent ? (
                    <span className="rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold text-ink-950">
                      Niveau actuel
                    </span>
                  ) : (
                    <Icon name="crown" size={18} className="text-gold" />
                  )}
                </div>

                <div className="relative mt-3 flex items-end justify-between gap-3">
                  <div>
                    <p className="text-3xl font-black leading-none text-white">{level.name}</p>
                    <p className="mt-1 text-[11px] text-slate-300">{level.tagline}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-gold">
                      {level.price === 0 ? 'Gratuit' : formatAriary(level.price)}
                    </p>
                    <p className="text-[10px] text-slate-400">
                      {level.price === 0 ? 'sans engagement' : `pour ${VIP_DURATION_DAYS} jours`}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-1 flex-col p-4">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-xl bg-ink-950/60 p-2.5">
                    <p className="text-slate-400">Tâches / jour</p>
                    <p className="mt-0.5 font-semibold text-white">{level.tasksPerDay}</p>
                  </div>
                  <div className="rounded-xl bg-ink-950/60 p-2.5">
                    <p className="text-slate-400">Gain max / tâche</p>
                    <p className="mt-0.5 font-semibold text-money">{formatAriary(maxReward)}</p>
                  </div>
                </div>

                <ul className="mt-3 flex-1 space-y-1.5">
                  {level.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-2 text-xs text-slate-300">
                      <Icon name="check" size={13} className="mt-0.5 shrink-0 text-money" />
                      {perk}
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => openTarget(level)}
                  disabled={isUnavailable || level.level <= user.vipLevel}
                  className={`mt-4 w-full ${
                    isUnavailable || isCurrent || isLower ? 'btn-ghost' : 'btn-primary'
                  } py-2.5`}
                >
                  {isUnavailable
                    ? 'Bientôt disponible'
                    : isCurrent
                    ? 'Votre niveau'
                    : isLower
                      ? 'Niveau inférieur'
                      : user.vipLevel === 0
                        ? `Choisir ${level.name}`
                        : `Passer en ${level.name}`}
                </button>
              </div>
              </div>
              {isUnavailable && (
                <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
                  <span className="flex items-center gap-2 rounded-full border border-gold/30 bg-ink-950/90 px-4 py-2 text-xs font-semibold text-gold shadow-lg backdrop-blur">
                    <Icon name="lock" size={14} />
                    Indisponible pour le moment
                  </span>
                </div>
              )}
            </article>
          )
        })}
      </div>

      {target && (
        <Modal title={`Passer en ${target.name}`} onClose={() => setTarget(null)}>
          <div className="space-y-2 rounded-2xl border border-line bg-ink-800/60 p-4 text-sm">
            <div className="flex justify-between text-slate-300">
              <span>Prix du niveau</span>
              <span>{formatAriary(target.price)}</span>
            </div>
            {refund > 0 && (
              <div className="flex justify-between text-money">
                <span>Remboursement 50 % {current.name}</span>
                <span>+{formatAriary(refund)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-line pt-2 font-semibold text-white">
              <span>À payer</span>
              <span>{formatAriary(netCost)}</span>
            </div>
            <div className="flex justify-between text-xs text-slate-400">
              <span>Capital après achat</span>
              <span>{formatAriary(wallet.balance - netCost)}</span>
            </div>
          </div>

          <p className="mt-3 text-xs text-slate-400">
            Votre abonnement {target.name} sera actif pendant {VIP_DURATION_DAYS} jours.
          </p>

          {insufficient && (
            <p className="mt-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              Solde insuffisant : rechargez votre capital avant de confirmer.
            </p>
          )}

          <button
            type="button"
            onClick={confirmPurchase}
            disabled={insufficient}
            className="btn-primary mt-3 w-full"
          >
            <Icon name="crown" size={16} />
            Confirmer l’achat
          </button>
        </Modal>
      )}
    </div>
  )
}
