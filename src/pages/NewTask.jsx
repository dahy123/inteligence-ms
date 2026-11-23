import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../contexts/AppContext'
import { NETWORKS } from '../components/NetworkBadge'
import NetworkBadge from '../components/NetworkBadge'
import { formatAriary } from '../lib/format'
import Icon from '../components/Icon'

const NETWORK_OPTIONS = ['youtube', 'facebook', 'tiktok', 'instagram']
const ACTIONS = ['Réaction', 'Abonnement', 'Partage', 'Commentaire']
const PRICE_PER_REACTION = 50

export default function NewTask() {
  const { wallet, createCampaign, showToast } = useApp()
  const navigate = useNavigate()
  const [network, setNetwork] = useState('youtube')
  const [action, setAction] = useState('Réaction')
  const [url, setUrl] = useState('')
  const [quantity, setQuantity] = useState('1000')

  const budget = Number(quantity || 0) * PRICE_PER_REACTION
  const insufficient = budget > wallet.balance

  async function handleSubmit(event) {
    event.preventDefault()
    if (Number(quantity) < 100) {
      showToast('La quantité minimum est de 100 réactions.', 'error')
      return
    }
    if (!url.trim().startsWith('http')) {
      showToast('Le lien doit commencer par http:// ou https://.', 'error')
      return
    }
    const result = await createCampaign({
      network,
      action,
      url: url.trim(),
      quantity: Number(quantity),
      budget,
    })
    if (!result.ok) {
      showToast(result.error, 'error')
      return
    }
    showToast('Campagne créée et en attente de validation.')
    navigate('/annonceur/campagnes')
  }

  return (
    <div className="space-y-6 animate-rise">
      <section>
        <Link to="/taches" className="text-xs font-semibold text-gold hover:text-gold-soft">
          ← Retour à l’espace annonceur
        </Link>
        <h1 className="mt-2 text-xl font-bold text-white">Nouvelle tâche</h1>
        <p className="mt-1 text-sm text-slate-400">
          Choisissez le réseau, l’action et la quantité. Les travailleurs réalisent la tâche.
        </p>
      </section>

      <form onSubmit={handleSubmit} className="space-y-5">
        <section className="card space-y-3">
          <h2 className="section-title">Réseau social</h2>
          <div className="grid grid-cols-2 gap-2">
            {NETWORK_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setNetwork(option)}
                className={`flex items-center gap-2 rounded-xl border p-2.5 text-xs font-semibold transition ${
                  network === option
                    ? 'border-gold bg-gold/10 text-white'
                    : 'border-line bg-ink-800/40 text-slate-300 hover:border-gold/40'
                }`}
              >
                <NetworkBadge network={option} />
                {NETWORKS[option].label}
              </button>
            ))}
          </div>
        </section>

        <section className="card space-y-3">
          <h2 className="section-title">Action demandée</h2>
          <div className="grid grid-cols-2 gap-2">
            {ACTIONS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setAction(option)}
                className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                  action === option
                    ? 'border-gold bg-gold/10 text-gold'
                    : 'border-line bg-ink-800/40 text-slate-300 hover:border-gold/40'
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </section>

        <section className="card space-y-3">
          <h2 className="section-title">Publication</h2>

          <div>
            <label htmlFor="url" className="mb-1 block text-xs text-slate-400">
              Lien de la publication
            </label>
            <input
              id="url"
              className="field"
              placeholder="https://..."
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              required
            />
          </div>

          <div>
            <label htmlFor="quantity" className="mb-1 block text-xs text-slate-400">
              Quantité de réactions (minimum 100)
            </label>
            <input
              id="quantity"
              type="number"
              min="100"
              step="100"
              className="field"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              required
            />
          </div>
        </section>

        <section className="card space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-400">Tarif</span>
            <span className="text-slate-200">50 000 Ar / 1 000 réactions</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-slate-400">Budget total</span>
            <span className="font-semibold text-gold">{formatAriary(budget)}</span>
          </div>
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Capital disponible</span>
            <span>{formatAriary(wallet.balance)}</span>
          </div>

          {insufficient && (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              Solde insuffisant : rechargez votre capital ou réduisez la quantité.
            </p>
          )}
        </section>

        <button type="submit" className="btn-primary w-full">
          <Icon name="megaphone" size={16} />
          Publier la campagne
        </button>
      </form>
    </div>
  )
}
