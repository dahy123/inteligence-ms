import { useEffect, useState } from 'react'
import { useApp } from '../contexts/AppContext'
import { formatAriary, formatDate } from '../lib/format'
import { VIP_LEVELS } from '../data/vipLevels'
import Icon from '../components/Icon'

export default function Affiliation() {
  const { referralCode, user, showToast, apiRequest } = useApp()
  const [details, setDetails] = useState(null)
  const referralLink = `${window.location.origin}/inscription?parrain=${encodeURIComponent(referralCode)}`
  const rate = details?.rate ?? 0.1
  const examples = VIP_LEVELS.filter((level) => level.price > 0).slice(0, 4)

  useEffect(() => {
    apiRequest('/api/affiliation')
      .then(setDetails)
      .catch(() => setDetails({ rate: 0.1, referrals: [] }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(referralLink)
      showToast('Lien d’invitation copié.')
    } catch {
      showToast('Impossible de copier le lien.', 'error')
    }
  }

  async function shareLink() {
    if (!navigator.share) {
      await copyLink()
      return
    }
    try {
      await navigator.share({
        title: 'Rejoins Smart Capital',
        text: 'Inscris-toi sur Smart Capital avec mon lien d’invitation.',
        url: referralLink,
      })
    } catch (error) {
      if (error.name !== 'AbortError') {
        showToast('Impossible de partager le lien.', 'error')
      }
    }
  }

  return (
    <div className="space-y-4 animate-rise">
      <section>
        <h1 className="text-xl font-bold text-white">Programme d’affiliation</h1>
        <p className="mt-1 text-sm text-slate-400">
          Recevez {Math.round(rate * 100)} % du prix du niveau VIP à chaque activation ou amélioration
          VIP d’un membre que vous avez invité.
        </p>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <div className="card">
          <p className="text-xs text-slate-400">Filleuls inscrits</p>
          <p className="mt-1 text-2xl font-bold text-white">{user.referralCount || 0}</p>
        </div>
        <div className="card">
          <p className="text-xs text-slate-400">Commissions reçues</p>
          <p className="mt-1 text-2xl font-bold text-money">{formatAriary(user.referralEarnings || 0)}</p>
        </div>
      </section>

      <section className="card space-y-3">
        <div>
          <p className="text-xs text-slate-400">Votre lien personnel</p>
          <p className="mt-2 break-all rounded-xl border border-line bg-ink-950/60 p-3 text-xs text-gold">
            {referralLink}
          </p>
        </div>
        <button type="button" onClick={copyLink} className="btn-primary w-full">
          <Icon name="copy" size={16} />
          Copier le lien
        </button>
        <button type="button" onClick={shareLink} className="btn-ghost w-full">
          <Icon name="link" size={16} />
          Partager l’invitation
        </button>
      </section>

      <section className="card">
        <p className="mb-2 text-sm font-semibold text-white">Ce que vous recevez</p>
        <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
          {examples.map((level) => (
            <div key={level.level} className="rounded-xl bg-ink-800/60 p-2.5">
              <p className="text-slate-400">{level.name} · {formatAriary(level.price)}</p>
              <p className="mt-0.5 font-bold text-money">+{formatAriary(Math.round(level.price * rate))}</p>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-slate-500">
          La commission est créditée sur votre capital dès que le filleul active son VIP, puis à
          chaque amélioration ou réactivation. Seul le parrain direct est rémunéré.
        </p>
      </section>

      <section className="card">
        <p className="mb-2 text-sm font-semibold text-white">Vos filleuls</p>
        {!details ? (
          <p className="py-4 text-center text-sm text-slate-400">Chargement…</p>
        ) : details.referrals.length === 0 ? (
          <p className="py-4 text-center text-sm text-slate-400">
            Aucun filleul pour le moment. Partagez votre lien pour commencer.
          </p>
        ) : (
          <ul className="divide-y divide-line/60">
            {details.referrals.map((item) => (
              <li key={item.id} className="flex items-center gap-3 py-2.5 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-slate-200">{item.name}</span>
                  <span className="block text-xs text-slate-500">
                    Inscrit le {formatDate(item.joinedAt)} · {item.vipActive ? `V${item.vipLevel} actif` : 'sans VIP'}
                  </span>
                </span>
                <span className={`font-semibold ${item.earned > 0 ? 'text-money' : 'text-slate-500'}`}>
                  {item.earned > 0 ? `+${formatAriary(item.earned)}` : '0 Ar'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
