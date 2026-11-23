import { useApp } from '../contexts/AppContext'
import Icon from '../components/Icon'

export default function Affiliation() {
  const { referralCode, user, showToast } = useApp()
  const referralLink = `${window.location.origin}/inscription?parrain=${encodeURIComponent(referralCode)}`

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
          Partagez votre lien pour inviter de nouveaux membres.
        </p>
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

      <section className="card flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-400">Membres inscrits avec votre code</p>
          <p className="mt-1 text-2xl font-bold text-gold">{user.referralCount || 0}</p>
        </div>
        <Icon name="users" size={26} className="text-gold" />
      </section>

      <p className="text-xs text-slate-500">
        Le lien associe l’inscription au compte qui vous a invité. Les commissions et primes ne
        sont pas activées dans cette version.
      </p>
    </div>
  )
}
