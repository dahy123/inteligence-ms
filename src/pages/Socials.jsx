import { useState } from 'react'
import { useApp } from '../contexts/AppContext'
import { NETWORKS } from '../components/NetworkBadge'
import NetworkBadge from '../components/NetworkBadge'
import Icon from '../components/Icon'

const SOCIAL_NETWORKS = ['youtube', 'facebook', 'tiktok', 'instagram']

export default function Socials() {
  const { user, linkSocial, unlinkSocial, showToast } = useApp()
  const [drafts, setDrafts] = useState({})

  function handleLink(network) {
    const handle = (drafts[network] || '').trim()
    if (!handle) {
      showToast('Saisissez votre identifiant ou le lien du profil.', 'error')
      return
    }
    linkSocial(network, handle.replace(/^@/, ''))
    setDrafts((prev) => ({ ...prev, [network]: '' }))
    showToast(`Compte ${NETWORKS[network].label} lié.`)
  }

  function handleUnlink(network) {
    unlinkSocial(network)
    showToast(`Compte ${NETWORKS[network].label} délié.`)
  }

  return (
    <div className="space-y-6 animate-rise">
      <section>
        <h1 className="text-xl font-bold text-white">Comptes sociaux</h1>
        <p className="mt-1 text-sm text-slate-400">
          Liez vos comptes pour vérifier les tâches réalisées.
        </p>
      </section>

      <div className="space-y-2">
        {SOCIAL_NETWORKS.map((network) => {
          const linkedHandle = user.socials?.[network]
          return (
            <div key={network} className="rounded-2xl border border-line bg-ink-900/70 p-3">
              <div className="flex items-center gap-3">
                <NetworkBadge network={network} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-100">
                      {NETWORKS[network].label}
                    </p>
                    {linkedHandle && (
                      <span className="chip border-money/30 text-money">
                        <Icon name="check" size={11} />
                        Lié
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-slate-400">
                    {linkedHandle ? `@${linkedHandle}` : 'Aucun compte lié'}
                  </p>
                </div>
              </div>

              {linkedHandle ? (
                <button
                  type="button"
                  onClick={() => handleUnlink(network)}
                  className="btn-ghost mt-3 w-full py-2 text-xs"
                >
                  Délier le compte
                </button>
              ) : (
                <div className="mt-3 flex gap-2">
                  <input
                    className="field py-2 text-xs"
                    placeholder="Nom d’utilisateur ou lien du profil"
                    value={drafts[network] || ''}
                    onChange={(event) =>
                      setDrafts((prev) => ({ ...prev, [network]: event.target.value }))
                    }
                  />
                  <button
                    type="button"
                    onClick={() => handleLink(network)}
                    className="btn-primary shrink-0 px-4 py-2 text-xs"
                  >
                    Lier
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <p className="text-xs text-slate-500">
        Vos identifiants ne sont jamais partagés avec les annonceurs. Ils servent uniquement à
        vérifier les réactions avant retrait.
      </p>
    </div>
  )
}
