import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../contexts/AppContext'
import { getBonusReward } from '../lib/bonus'
import { formatAriary } from '../lib/format'
import Modal from '../components/Modal'
import NetworkBadge, { NETWORKS } from '../components/NetworkBadge'
import ProofUpload from '../components/ProofUpload'
import Icon from '../components/Icon'

function campaignRank(campaign, bonusClaims) {
  if (campaign.status === 'Terminée' || campaign.progress >= campaign.quantity) return 2
  if (bonusClaims.includes(campaign.id)) return 1
  return 0
}

export default function BonusTasks() {
  const { user, campaigns, bonusClaims, transactions, completeBonusTask, showToast } = useApp()
  const [selected, setSelected] = useState(null)
  const [proofUrl, setProofUrl] = useState('')
  const [proofFile, setProofFile] = useState(null)

  const orderedCampaigns = [...campaigns].sort(
    (a, b) => campaignRank(a, bonusClaims) - campaignRank(b, bonusClaims),
  )
  function isOwnCampaign(campaign) {
    return campaign.createdBy === user.email
  }

  // On ne compte pas ses propres campagnes dans les missions disponibles
  const availableCount = campaigns.filter(
    (campaign) => campaignRank(campaign, bonusClaims) === 0 && !isOwnCampaign(campaign),
  ).length
  const bonusEarned = transactions
    .filter((entry) => entry.type === 'bonus')
    .reduce((total, entry) => total + entry.amount, 0)

  function openTask(campaign) {
    if (bonusClaims.includes(campaign.id)) return
    if (isOwnCampaign(campaign)) return
    setProofUrl('')
    setProofFile(null)
    setSelected(campaign)
  }

  function closeModal() {
    if (proofUrl) URL.revokeObjectURL(proofUrl)
    setProofUrl('')
    setProofFile(null)
    setSelected(null)
  }

  async function submitProof() {
    if (!proofUrl) {
      showToast('Ajoutez la capture de la tâche.', 'error')
      return
    }
    const result = await completeBonusTask(selected, proofFile)
    if (!result.ok) {
      showToast(result.error, 'error')
      return
    }
    showToast(`Preuve envoyée : +${formatAriary(result.reward)} crédités.`)
    if (proofUrl) URL.revokeObjectURL(proofUrl)
    setProofUrl('')
    setProofFile(null)
    setSelected(null)
  }

  return (
    <div className="space-y-6 animate-rise">
      <section className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Tâches bonus</h1>
          <p className="text-sm text-slate-400">Missions publiées par les annonceurs.</p>
        </div>
        <span className="chip border-gold/30 text-gold">Hors quota</span>
      </section>

      {user.mode === 'advertiser' && (
        <section className="card flex items-center gap-3 border-gold/30 bg-gold/5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold">
            <Icon name="megaphone" size={20} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white">Mode annonceur</p>
            <p className="text-xs text-slate-400">Vos campagnes apparaissent ici pour les travailleurs.</p>
          </div>
          <Link to="/annonceur/nouvelle-tache" className="btn-primary shrink-0 px-3 py-2 text-xs">
            Créer
          </Link>
        </section>
      )}

      <section className="card">
        <div className="flex items-center gap-2">
          <Icon name="spark" size={18} className="text-gold" />
          <h2 className="text-sm font-semibold text-white">Comment ça marche</h2>
        </div>
        <ul className="mt-3 space-y-1.5 text-xs text-slate-400">
          <li className="flex gap-2">
            <Icon name="check" size={13} className="mt-0.5 shrink-0 text-money" />
            Ces tâches ne comptent pas dans votre quota quotidien.
          </li>
          <li className="flex gap-2">
            <Icon name="camera" size={13} className="mt-0.5 shrink-0 text-money" />
            Une capture d’écran est obligatoire pour chaque mission.
          </li>
          <li className="flex gap-2">
            <Icon name="lock" size={13} className="mt-0.5 shrink-0 text-money" />
            Chaque campagne ne peut être réalisée qu’une seule fois.
          </li>
        </ul>
      </section>

      <div className="grid grid-cols-2 gap-2 text-center">
        <div className="card p-3">
          <p className="text-lg font-bold text-gold">{availableCount}</p>
          <p className="text-[11px] text-slate-400">Missions disponible(s)</p>
        </div>
        <div className="card p-3">
          <p className="text-lg font-bold text-money">{formatAriary(bonusEarned)}</p>
          <p className="text-[11px] text-slate-400">Gains bonus</p>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="section-title">Campagnes en cours</h2>

        {orderedCampaigns.length === 0 ? (
          <div className="card text-center text-sm text-slate-400">
            Aucune campagne pour le moment. Passez en mode annonceur pour en créer une.
          </div>
        ) : (
          orderedCampaigns.map((campaign) => {
            const claimed = bonusClaims.includes(campaign.id)
            const full = campaign.status === 'Terminée' || campaign.progress >= campaign.quantity
            const ownCampaign = isOwnCampaign(campaign)
            const disabled = claimed || full || ownCampaign
            const percent = Math.min(
              100,
              Math.round((campaign.progress / campaign.quantity) * 100),
            )

            return (
              <div key={campaign.id} className="card space-y-3">
                <div className="flex items-center gap-3">
                  <NetworkBadge network={campaign.network} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-100">
                      {campaign.quantity} × {campaign.action.toLowerCase()}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">
                      {NETWORKS[campaign.network]?.label || 'Réseau'} ·{' '}
                      {formatAriary(getBonusReward(campaign))} / tâche
                      {ownCampaign && ' · Votre campagne'}
                    </p>
                  </div>
                  <span
                    className={`chip ${
                      claimed || full ? 'border-money/30 text-money' : 'border-gold/30 text-gold'
                    }`}
                  >
                    {claimed ? 'Réalisée' : full ? 'Terminée' : campaign.status}
                  </span>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-slate-500">
                    <span>
                      {campaign.progress} / {campaign.quantity} réalisées
                    </span>
                    <span>Reste {Math.max(0, campaign.quantity - campaign.progress)}</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-ink-800">
                    <div
                      className="h-full rounded-full bg-gold"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openTask(campaign)}
                  disabled={disabled}
                  className="btn-primary w-full py-2.5 text-xs"
                >
                  <Icon name={disabled ? 'check' : 'spark'} size={14} />
                  {claimed
                    ? 'Tâche réalisée'
                    : full
                      ? 'Campagne terminée'
                      : ownCampaign
                        ? 'Votre campagne'
                        : 'Accepter la tâche'}
                </button>
              </div>
            )
          })
        )}
      </section>

      {selected && (
        <Modal title="Tâche bonus" onClose={closeModal}>
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-ink-800/60 p-3">
            <NetworkBadge network={selected.network} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-100">
                {selected.action}
              </p>
              <p className="text-xs text-money">
                Gain : {formatAriary(getBonusReward(selected))}
              </p>
            </div>
          </div>

          {selected.url && (
            <a
              href={selected.url}
              target="_blank"
              rel="noreferrer"
              className="mt-3 flex items-center gap-2 rounded-xl border border-line bg-ink-800/40 px-3 py-2 text-xs text-gold hover:border-gold/40"
            >
              <Icon name="link" size={14} className="shrink-0" />
              <span className="truncate">{selected.url}</span>
            </a>
          )}

          <a
            href={selected.url}
            target="_blank"
            rel="noreferrer"
            className="btn-ghost mt-2 w-full"
          >
            Ouvrir la publication
          </a>

          <section className="mt-4 rounded-2xl border border-line bg-ink-950/40 p-3">
            <h3 className="text-sm font-semibold text-white">Étapes à suivre</h3>
            <ol className="mt-3 space-y-3">
              {[
                { title: 'Ouvrir le lien', detail: 'Cliquez sur « Ouvrir la publication » ci-dessus.' },
                { title: 'Réaliser l’action demandée', detail: selected.action },
                { title: 'Faire une capture d’écran', detail: 'Montrez clairement le like, l’abonnement ou l’action réalisée.' },
                { title: 'Téléverser la capture', detail: 'Ajoutez votre image dans « Capture de la preuve » ci-dessous.' },
                { title: 'Confirmer la tâche', detail: 'Cliquez sur « Confirmer et envoyer la preuve » pour terminer.' },
              ].map((step, index) => (
                <li key={step.title} className="flex items-start gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold/15 text-[11px] font-bold text-gold">
                    {index + 1}
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-slate-100">{step.title}</p>
                    <p className="mt-0.5 text-xs text-slate-400">{step.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <div className="mt-3">
            <ProofUpload
              value={proofUrl}
              onChange={setProofUrl}
              onFileChange={setProofFile}
              onError={(message) => showToast(message, 'error')}
              label="Capture de la preuve"
              emptyText="Téléverser ma capture"
            />
          </div>

          <p className="mt-3 text-xs text-slate-500">
            Capture obligatoire. Cette tâche ne compte pas dans votre quota quotidien.
          </p>

          <button type="button" onClick={submitProof} className="btn-primary mt-3 w-full">
            <Icon name="check" size={16} />
            Confirmer et envoyer la preuve
          </button>
        </Modal>
      )}
    </div>
  )
}
