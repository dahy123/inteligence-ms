import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../contexts/AppContext'
import Icon from '../components/Icon'

export default function ChangePassword({ forced = false }) {
  const { user, changePassword, logout, showToast } = useApp()
  const navigate = useNavigate()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const minLength = user?.role === 'admin' ? 8 : 6

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (newPassword.length < minLength) {
      setError(`Le nouveau mot de passe doit contenir au moins ${minLength} caractères.`)
      return
    }
    if (newPassword !== confirmation) {
      setError('Les deux nouveaux mots de passe ne correspondent pas.')
      return
    }
    setBusy(true)
    const result = await changePassword(currentPassword, newPassword)
    setBusy(false)
    if (!result.ok) {
      setError(result.error)
      return
    }
    showToast('Mot de passe modifié.')
    setCurrentPassword('')
    setNewPassword('')
    setConfirmation('')
    if (!forced) navigate(-1)
  }

  async function handleLogout() {
    await logout()
    navigate('/connexion')
  }

  const form = (
    <form onSubmit={handleSubmit} className="card space-y-3">
      {[
        ['current-password', 'Mot de passe actuel', currentPassword, setCurrentPassword, 'current-password'],
        ['new-password', 'Nouveau mot de passe', newPassword, setNewPassword, 'new-password'],
        ['confirm-password', 'Confirmer le nouveau mot de passe', confirmation, setConfirmation, 'new-password'],
      ].map(([id, label, value, setValue, autoComplete]) => (
        <div key={id}>
          <label htmlFor={id} className="mb-1 block text-xs font-medium text-slate-400">
            {label}
          </label>
          <input
            id={id}
            type="password"
            className="field"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            autoComplete={autoComplete}
            required
          />
        </div>
      ))}
      <p className="text-[11px] text-slate-500">Au moins {minLength} caractères.</p>

      {error && (
        <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          {error}
        </p>
      )}

      <button type="submit" className="btn-primary w-full" disabled={busy}>
        <Icon name="lock" size={16} />
        Enregistrer le mot de passe
      </button>
    </form>
  )

  if (forced) {
    return (
      <div className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-5 py-10">
        <div className="mb-6 text-center animate-rise">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gold text-ink-950">
            <Icon name="lock" size={26} />
          </div>
          <h1 className="mt-4 text-xl font-bold text-white">Choisissez votre mot de passe</h1>
          <p className="mt-1 text-sm text-slate-400">
            Ce compte utilise encore le mot de passe initial. Remplacez-le pour continuer.
          </p>
        </div>
        {form}
        <button type="button" onClick={handleLogout} className="btn-ghost mt-4 w-full text-rose-400">
          <Icon name="logout" size={16} />
          Déconnexion
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-md space-y-5 animate-rise">
      <div>
        <h1 className="text-xl font-bold text-white">Changer le mot de passe</h1>
        <p className="mt-1 text-sm text-slate-400">{user?.email || user?.phone}</p>
      </div>
      {form}
    </div>
  )
}
