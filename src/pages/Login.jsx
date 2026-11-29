import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useApp } from '../contexts/AppContext'
import Logo from '../components/Logo'
import ThemeToggle from '../components/ThemeToggle'

// Format phone number as 03x xx xxx xx (e.g., 034 12 345 67)
function formatPhone(value) {
  const digits = String(value || '').replace(/\D/g, '')
  if (digits.length <= 3) return digits
  if (digits.length <= 5) return `${digits.slice(0, 3)} ${digits.slice(3)}`
  if (digits.length <= 8) return `${digits.slice(0, 3)} ${digits.slice(3, 5)} ${digits.slice(5)}`
  return `${digits.slice(0, 3)} ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8)}`
}

export default function Login() {
  const { user, login } = useApp()
  const navigate = useNavigate()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  if (user) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/tableau-de-bord'} replace />
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const result = await login(identifier, password)
    if (!result.ok) {
      setError(result.error)
      return
    }
    navigate(result.user?.role === 'admin' ? '/admin' : '/tableau-de-bord')
  }

  return (
    <div className="relative mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-10">
      <ThemeToggle className="absolute right-5 top-5" />
      <div className="mb-8 text-center animate-rise">
        <Logo size={72} className="mx-auto shadow-xl shadow-gold/20" />
        <p className="mt-5 text-xs font-black tracking-[0.3em] text-gold">SMART CAPITAL</p>
        <h1 className="mt-2 text-2xl font-bold text-white">Bon retour</h1>
        <p className="mt-1 text-sm text-slate-400">
          Connectez-vous pour retrouver votre capital et vos tâches.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card space-y-3 animate-rise">
        <div>
          <label htmlFor="identifier" className="mb-1 block text-xs font-medium text-slate-400">
            Numéro de téléphone
          </label>
          <input
            id="identifier"
            type="text"
            inputMode="tel"
            autoComplete="username"
            className="field"
            placeholder="034 00 000 00"
            value={identifier}
            maxLength={13}
            onChange={(event) => setIdentifier(formatPhone(event.target.value))}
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
      </form>

      <p className="mt-6 text-center text-sm text-slate-400">
        Pas encore de compte ?{' '}
        <Link to="/inscription" className="font-semibold text-gold hover:text-gold-soft">
          Créer un compte
        </Link>
      </p>
    </div>
  )
}
