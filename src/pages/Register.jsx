import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useApp } from '../contexts/AppContext'
import Icon from '../components/Icon'
import ThemeToggle from '../components/ThemeToggle'

export default function Register() {
  const { user, register } = useApp()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  // A shared invitation link (?parrain=CODE) fills the code and locks it.
  const invitedBy = (searchParams.get('parrain') || '').trim()
  const [referralCode, setReferralCode] = useState(invitedBy)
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
    const result = await register({
      name,
      phone,
      password,
      referralCode: invitedBy || referralCode,
    })
    if (!result.ok) {
      setError(result.error)
      return
    }
    navigate('/tableau-de-bord')
  }

  return (
    <div className="relative mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-10">
      <ThemeToggle className="absolute right-5 top-5" />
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
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            className="field"
            placeholder="034 00 000 00"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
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
            autoComplete="new-password"
            className="field"
            placeholder="6 caractères minimum"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="referralCode" className="mb-1 block text-xs font-medium text-slate-400">
            {invitedBy ? 'Code d’invitation' : 'Code d’invitation (facultatif)'}
          </label>
          <div className="relative">
            <input
              id="referralCode"
              className={`field ${invitedBy ? 'cursor-not-allowed pr-10 font-mono font-semibold text-gold opacity-80' : ''}`}
              placeholder="Code reçu d’un membre"
              value={referralCode}
              onChange={(event) => setReferralCode(event.target.value)}
              disabled={Boolean(invitedBy)}
              aria-describedby={invitedBy ? 'referralCodeHint' : undefined}
            />
            {invitedBy && (
              <Icon
                name="lock"
                size={15}
                className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-500"
              />
            )}
          </div>
          {invitedBy && (
            <p id="referralCodeHint" className="mt-1 text-[11px] text-slate-500">
              Rempli automatiquement par le lien d’invitation.
            </p>
          )}
        </div>

        {error && (
          <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
            {error}
            {invitedBy && error.includes('invitation') && (
              <>
                {' '}
                <Link
                  to="/inscription"
                  onClick={() => {
                    setReferralCode('')
                    setError('')
                  }}
                  className="font-semibold underline"
                >
                  S’inscrire sans code
                </Link>
              </>
            )}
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
