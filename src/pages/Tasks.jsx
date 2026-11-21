import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../contexts/AppContext'
import { TASKS } from '../data/tasks'
import { formatAriary, formatDate } from '../lib/format'
import GiftBox from '../components/GiftBox'
import NetworkBadge, { NETWORKS } from '../components/NetworkBadge'
import Icon from '../components/Icon'

// Section 3 : raccourcis vers les tâches supplémentaires des réseaux.
const SUPPLEMENTARY_NETWORKS = ['youtube', 'facebook', 'tiktok', 'instagram']

function WorkerTasks() {
  const { user, claimedToday, remainingToday, tasksPerDay, claimTask, showToast } = useApp()

  function pickGiftIds() {
    const levelTasks = TASKS.filter((task) => task.minLevel <= user.vipLevel)
    const fresh = levelTasks.filter((task) => !claimedToday.includes(task.id))
    const used = levelTasks.filter((task) => claimedToday.includes(task.id))
    // Trois cadeaux sont toujours affichés : les tâches validées complètent la sélection.
    return [...fresh.sort(() => Math.random() - 0.5), ...used]
      .slice(0, 3)
      .map((task) => task.id)
  }

  const [giftIds, setGiftIds] = useState(pickGiftIds)

  const gifts = giftIds
    .map((id) => TASKS.find((task) => task.id === id))
    .filter(Boolean)

  function retrieve() {
    if (remainingToday === 0) {
      showToast('Quota atteint pour aujourd’hui. Revenez demain.', 'error')
      return
    }

    const picked = pickGiftIds()
    if (picked.length === 0) {
      showToast('Aucune nouvelle tâche disponible. Revenez demain.', 'error')
      return
    }

    setGiftIds(picked)
    showToast(`${picked.length} cadeau(x) prêts à être ouverts.`)
  }

  // Le clic sur un cadeau crédite directement la récompense, sans redirection.
  function openGift(task) {
    const result = claimTask(task)
    if (!result.ok) {
      showToast(result.error, 'error')
      return
    }
    showToast(`+${formatAriary(task.reward)} crédités sur votre capital.`)
  }

  return (
    <div className="space-y-4 animate-rise">
      <section className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Tâches quotidiennes</h1>
          <p className="text-sm text-slate-400">Cliquez sur un cadeau pour révéler la récompense.</p>
        </div>
        <span className="chip border-gold/30 text-gold">
          {claimedToday.length}/{tasksPerDay}
        </span>
      </section>

      <section className="relative overflow-hidden rounded-3xl border border-line bg-ink-900/70 p-4">
        <div className="pointer-events-none absolute -right-8 -top-10 h-32 w-32 rounded-full bg-gold/10 blur-2xl" />
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold/15 text-gold">
            <Icon name="gift" size={22} />
          </span>
          <div>
            <h2 className="text-base font-semibold text-white">Récupérer une tâche</h2>
            <p className="text-xs text-slate-400">
              {remainingToday} tâche(s) restante(s) aujourd’hui.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={retrieve}
          disabled={remainingToday === 0}
          className="btn-primary mt-3 w-full"
        >
          <Icon name="spark" size={16} />
          Récupérer mes cadeaux
        </button>
      </section>

      <section>
        <h2 className="section-title mb-3">Vos cadeaux</h2>

        {gifts.length === 0 ? (
          <div className="card text-center text-sm text-slate-400">
            Aucune tâche disponible pour l’instant.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2">
              {gifts.map((task) => (
                <GiftBox
                  key={task.id}
                  task={task}
                  opened={claimedToday.includes(task.id)}
                  onOpen={() => openGift(task)}
                />
              ))}
            </div>
            {gifts.some((task) => !claimedToday.includes(task.id)) && (
              <p className="mt-2 text-center text-xs text-slate-500">
                Cliquez sur un cadeau pour révéler et encaisser la récompense. {remainingToday}{' '}
                validation(s) possible(s) aujourd’hui.
              </p>
            )}
          </>
        )}
      </section>

      <section className="space-y-2">
        <div className="mb-1 flex items-center justify-between">
          <h2 className="section-title">Tâches supplémentaires</h2>
          <Link to="/taches-bonus" className="text-xs font-semibold text-gold hover:text-gold-soft">
            Tout voir
          </Link>
        </div>
        {SUPPLEMENTARY_NETWORKS.map((network) => (
          <Link
            key={network}
            to="/taches-bonus"
            className="flex items-center gap-3 rounded-2xl border border-line bg-ink-900/70 p-3 transition hover:border-gold/40"
          >
            <NetworkBadge network={network} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-100">{NETWORKS[network].label}</p>
              <p className="truncate text-xs text-slate-400">
                Missions rémunérées hors quota quotidien.
              </p>
            </div>
            <Icon name="chevron" size={16} className="text-slate-500" />
          </Link>
        ))}
      </section>
    </div>
  )
}

function AdvertiserTasks() {
  const { campaigns } = useApp()
  const recent = campaigns.slice(0, 3)
  const engaged = campaigns.reduce((total, item) => total + item.budget, 0)

  return (
    <div className="space-y-6 animate-rise">
      <section>
        <h1 className="text-xl font-bold text-white">Espace annonceur</h1>
        <p className="text-sm text-slate-400">
          Publiez des campagnes de réactions sur vos publications.
        </p>
      </section>

      <section className="relative overflow-hidden rounded-3xl border border-gold/25 bg-gradient-to-br from-ink-800 via-ink-900 to-ink-950 p-5">
        <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-gold/10 blur-2xl" />
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold/15 text-gold">
            <Icon name="megaphone" size={22} />
          </span>
          <div>
            <h2 className="text-base font-semibold text-white">Créer une campagne</h2>
            <p className="text-xs text-slate-400">
              50 000 Ar pour 1 000 réactions. Vos campagnes apparaissent dans Tâches bonus.
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-xl bg-ink-950/60 p-3">
            <p className="text-slate-400">Campagnes</p>
            <p className="mt-1 font-semibold text-white">{campaigns.length}</p>
          </div>
          <div className="rounded-xl bg-ink-950/60 p-3">
            <p className="text-slate-400">Budget engagé</p>
            <p className="mt-1 font-semibold text-gold">{formatAriary(engaged)}</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <Link to="/annonceur/nouvelle-tache" className="btn-primary">
            <Icon name="plus" size={16} />
            Créer
          </Link>
          <Link to="/annonceur/campagnes" className="btn-ghost">
            Mes campagnes
          </Link>
        </div>
      </section>

      <section>
        <h2 className="section-title mb-3">Campagnes récentes</h2>

        {recent.length === 0 ? (
          <div className="card text-center text-sm text-slate-400">
            Aucune campagne pour l’instant. Créez votre première tâche pour la communauté.
          </div>
        ) : (
          <div className="space-y-2">
            {recent.map((campaign) => (
              <div
                key={campaign.id}
                className="flex items-center gap-3 rounded-2xl border border-line bg-ink-900/70 p-3"
              >
                <NetworkBadge network={campaign.network} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-100">
                    {campaign.quantity} × {campaign.action.toLowerCase()}
                  </p>
                  <p className="text-[11px] text-slate-500">{formatDate(campaign.createdAt)}</p>
                </div>
                <span className="chip border-gold/30 text-gold">{campaign.status}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <Link
        to="/annonceur/nouvelle-tache"
        aria-label="Créer une tâche"
        className="fixed bottom-6 right-5 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-gold text-ink-950 shadow-xl shadow-gold/30 transition hover:bg-gold-soft active:scale-95"
      >
        <Icon name="plus" size={26} />
      </Link>
    </div>
  )
}

export default function Tasks() {
  const { user } = useApp()
  return user.mode === 'advertiser' ? <AdvertiserTasks /> : <WorkerTasks />
}
