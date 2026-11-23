import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useApp } from '../contexts/AppContext'
import Icon from '../components/Icon'

export default function Login() {
  const { user, login } = useApp()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  if (user) {
    return <Navigate to="/tableau-de-bord" replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const result = await login(email, password)
    if (!result.ok) {
      setError(result.error)
      return
    }
    navigate('/tableau-de-bord')
  }

  async function useDemoAccount() {
    setEmail('demo@smartcapital.mg')
    setPassword('demo123')
    setError('')
    const result = await login('demo@smartcapital.mg', 'demo123')
    if (result.ok) {
      navigate('/tableau-de-bord')
    }
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-10">
      <div className="mb-8 text-center animate-rise">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gold text-ink-950 shadow-xl shadow-gold/20">
          <Icon name="spark" size={30} />
        </div>
        <p className="mt-5 text-xs font-black tracking-[0.3em] text-gold">SMART CAPITAL</p>
        <h1 className="mt-2 text-2xl font-bold text-white">Bon retour</h1>
        <p className="mt-1 text-sm text-slate-400">
          Connectez-vous pour retrouver votre capital et vos tâches.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-3 animate-rise">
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
            placeholder="•••••••"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </div>

        {error && (
          <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
          </p>
        )}

        <button type="submit" className="btn-primary w-full">
          Se connecter
        </button>

        <button type="button" onClick={useDemoAccount} className="btn-ghost w-full">
          Utiliser le compte de démonstration
        </button>
      </form>

      <div className="mt-4 rounded-2xl border border-line bg-ink-900/50 p-3 text-center text-xs text-slate-400">
        Compte démo : <span className="text-slate-200">demo@smartcapital.mg</span> /{' '}
        <span className="text-slate-200">demo123</span>
      </div>

      <p className="mt-6 text-center text-sm text-slate-400">
        Pas encore de compte ?{' '}
        <Link to="/inscription" className="font-semibold text-gold hover:text-gold-soft">
          Créer un compte
        </Link>
      </p>
    </div>
  )
}
