import { Link } from 'react-router-dom'
import { useApp } from '../contexts/AppContext'
import { formatAriary, formatDate } from '../lib/format'
import NetworkBadge from '../components/NetworkBadge'
import Icon from '../components/Icon'

export default function Campaigns() {
  const { user, campaigns } = useApp()
  const myCampaigns = campaigns.filter((campaign) => campaign.createdBy === user?.email)

  return (
    <div className="space-y-6 animate-rise">
      <section className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Mes campagnes</h1>
          <p className="mt-1 text-sm text-slate-400">Suivez l’état de vos tâches publiées.</p>
        </div>
        <Link to="/annonceur/nouvelle-tache" className="btn-primary px-3 py-2 text-xs">
          <Icon name="plus" size={14} />
          Créer
        </Link>
      </section>

      {myCampaigns.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 py-8 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-ink-800 text-gold">
            <Icon name="megaphone" size={22} />
          </span>
          <p className="text-sm text-slate-300">Aucune campagne pour l’instant.</p>
          <Link to="/annonceur/nouvelle-tache" className="btn-primary">
            Créer ma première tâche
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {myCampaigns.map((campaign) => {
            const percent = Math.min(
              100,
              Math.round((campaign.progress / campaign.quantity) * 100),
            )
            return (
              <div key={campaign.id} className="card space-y-3">
                <div className="flex items-center gap-3">
                  <NetworkBadge network={campaign.network} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-100">
                      {campaign.quantity} × {campaign.action.toLowerCase()}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Créée le {formatDate(campaign.createdAt)}
                    </p>
                  </div>
                  <span className="chip border-gold/30 text-gold">{campaign.status}</span>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      {campaign.progress} / {campaign.quantity} réalisées
                    </span>
                    <span>{percent} %</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-ink-800">
                    <div
                      className="h-full rounded-full bg-gold"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="truncate text-slate-400">{campaign.url}</span>
                  <span className="shrink-0 font-semibold text-slate-200">
                    {formatAriary(campaign.budget)}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
