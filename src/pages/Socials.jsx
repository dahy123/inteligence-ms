import { useState } from 'react'
import { useApp } from '../contexts/AppContext'
import { NETWORKS } from '../components/NetworkBadge'
import NetworkBadge from '../components/NetworkBadge'
import Icon from '../components/Icon'
import { apiUrl } from '../lib/apiUrl'

const SOCIAL_NETWORKS = ['youtube', 'facebook', 'instagram']

export default function Socials() {
  const { state, unlinkSocial, showToast } = useApp()
  const [drafts, setDrafts] = useState({})
  const [loadingProvider, setLoadingProvider] = useState('')

  async function handleManualVerification(network) {
    const profileUrl = (drafts[network] || '').trim()
    if (!profileUrl) {
      showToast('Ajoutez le lien complet de votre profil.', 'error')
      return
    }
    setLoadingProvider(network)
    try {
      const response = await fetch(apiUrl('/api/social-verifications/start'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: network, profileUrl }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Demande impossible.')
      showToast('Code créé. Ajoutez-le dans la bio de votre profil.')
      window.location.reload()
    } catch (error) {
      showToast(error.message, 'error')
      setLoadingProvider('')
    }
  }

  async function handleCodeCheck(network) {
    setLoadingProvider(network)
    try {
      const response = await fetch(apiUrl('/api/social-verifications/check'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: network }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Vérification impossible.')
      showToast(`Compte ${NETWORKS[network].label} vérifié.`)
      window.location.reload()
    } catch (error) {
      showToast(error.message, 'error')
      setLoadingProvider('')
    }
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
          Vérifiez vos comptes avec un code temporaire placé dans votre bio.
        </p>
      </section>

      <div className="space-y-2">
        {SOCIAL_NETWORKS.map((network) => {
          const verification = state?.socialVerifications?.find(
            (item) => item.provider === network,
          )
          const pending = verification?.status === 'pending'
          const verified = verification?.status === 'verified'

          return (
            <div key={network} className="rounded-2xl border border-line bg-ink-900/70 p-3">
              <div className="flex items-center gap-3">
                <NetworkBadge network={network} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-slate-100">
                      {NETWORKS[network].label}
                    </p>
                    {verified && (
                      <span className="chip border-money/30 text-money">
                        <Icon name="check" size={11} />
                        Vérifié
                      </span>
                    )}
                    {pending && (
                      <span className="chip border-gold/30 text-gold">En attente</span>
                    )}
                  </div>
                  <p className="truncate text-xs text-slate-400">
                    {verification?.profileUrl || 'Aucun compte vérifié'}
                  </p>
                </div>
              </div>

              {verified || pending ? (
                verified ? (
                  <button
                    type="button"
                    onClick={() => handleUnlink(network)}
                    className="btn-ghost mt-3 w-full py-2 text-xs"
                  >
                    Délier le compte
                  </button>
                ) : (
                  <div className="mt-3 rounded-xl border border-gold/30 bg-gold/5 p-3">
                    <p className="text-xs text-slate-400">
                      Ajoutez ce code dans votre bio publique :
                    </p>
                    <p className="mt-2 select-all text-center text-base font-black tracking-widest text-gold">
                      {verification.verificationCode}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleCodeCheck(network)}
                      disabled={loadingProvider === network}
                      className="btn-primary mt-3 w-full py-2 text-xs"
                    >
                      {loadingProvider === network
                        ? 'Vérification en cours…'
                        : 'Vérifier ma bio'}
                    </button>
                  </div>
                )
              ) : (
                <div className="mt-3 flex gap-2">
                  <input
                    className="field py-2 text-xs"
                    placeholder="Lien complet du profil"
                    value={drafts[network] || ''}
                    onChange={(event) =>
                      setDrafts((prev) => ({ ...prev, [network]: event.target.value }))
                    }
                  />
                  <button
                    type="button"
                    onClick={() => handleManualVerification(network)}
                    disabled={loadingProvider === network}
                    className="btn-primary shrink-0 px-3 py-2 text-xs"
                  >
                    {loadingProvider === network ? 'Création…' : 'Vérifier'}
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <p className="text-xs text-slate-500">
        La vérification manuelle doit être approuvée avant toute activation des tâches
        réservées à ce compte.
      </p>
    </div>
  )
}
