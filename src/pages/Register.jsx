import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useApp } from '../contexts/AppContext'
import Icon from '../components/Icon'

export default function Register() {
  const { user, register } = useApp()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [referralCode, setReferralCode] = useState(() => searchParams.get('parrain') || '')
  const [error, setError] = useState('')

  if (user) {
    return <Navigate to="/tableau-de-bord" replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.')
      return
    }
    const result = await register({ name, phone, email, password, referralCode })
    if (!result.ok) {
      setError(result.error)
      return
    }
    navigate('/tableau-de-bord')
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-10">
      <div className="mb-6 text-center animate-rise">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gold text-ink-950 shadow-xl shadow-gold/20">
          <Icon name="spark" size={30} />
        </div>
        <p className="mt-5 text-xs font-black tracking-[0.3em] text-gold">SMART CAPITAL</p>
        <h1 className="mt-2 text-2xl font-bold text-white">Créer un compte</h1>
        <p className="mt-1 text-sm text-slate-400">
          Commencez gratuitement, passez VIP quand vous êtes prêt.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-3 animate-rise">
        <div>
          <label htmlFor="name" className="mb-1 block text-xs font-medium text-slate-400">
            Nom complet
          </label>
          <input
            id="name"
            className="field"
            placeholder="Votre nom"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="phone" className="mb-1 block text-xs font-medium text-slate-400">
            Numéro Mobile Money
          </label>
          <input
            id="phone"
            className="field"
            placeholder="034 00 000 00"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="email" className="mb-1 block text-xs font-medium text-slate-400">
            Adresse e-mail
          </label>
          <input
            id="email"
            type="email"
            className="field"
            placeholder="vous@exemple.mg"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-1 block text-xs font-medium text-slate-400">
            Mot de passe
          </label>
          <input
            id="password"
            type="password"
            className="field"
            placeholder="6 caractères minimum"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="referralCode" className="mb-1 block text-xs font-medium text-slate-400">
            Code d’invitation (facultatif)
          </label>
          <input
            id="referralCode"
            className="field"
            placeholder="Code reçu d’un membre"
            value={referralCode}
            onChange={(event) => setReferralCode(event.target.value)}
          />
        </div>

        {error && (
          <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </p>
        )}

        <button type="submit" className="btn-primary w-full">
          Créer mon compte
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-400">
        Déjà inscrit ?{' '}
        <Link to="/connexion" className="font-semibold text-gold hover:text-gold-soft">
          Se connecter
        </Link>
      </p>
    </div>
  )
}
