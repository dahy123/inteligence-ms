import { useState } from 'react'
import Modal from '../../components/Modal'
import Icon from '../../components/Icon'
import { useApp } from '../../contexts/AppContext'
import { formatAriary } from '../../lib/format'

// Confirmation before deleting a member: the deletion removes their wallet, history,
// payments, campaigns and referral commissions, and cannot be undone.
export default function DeleteUserModal({ user, onClose, onDeleted }) {
  const { apiRequest, showToast, apiLoading } = useApp()
  const [busy, setBusy] = useState(false)

  async function confirmDelete() {
    setBusy(true)
    try {
      showToast('Suppression en cours...', 'info')
      await apiRequest(`/api/admin/users/${user.id}`, { method: 'DELETE' })
      showToast(`${user.name} a été supprimé.`)
      onDeleted?.(user)
    } catch (error) {
      showToast(error.message, 'error')
      setBusy(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title="Supprimer cet utilisateur ?" onClose={() => setBusy(false)}>
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl border border-line bg-ink-950/40 p-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-500/10 text-rose-400">
            <Icon name="trash" size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{user.name}</p>
            <p className="truncate font-mono text-xs text-slate-400">{user.email || user.phone}</p>
          </div>
          {user.balance !== undefined && (
            <p className="text-right text-xs text-slate-400">
              Solde
              <span className="block text-sm font-bold text-slate-100">{formatAriary(user.balance)}</span>
            </p>
          )}
        </div>

        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          <p className="font-semibold">Action définitive.</p>
          <p className="mt-1">
            Le compte, son portefeuille{user.balance > 0 ? ` (${formatAriary(user.balance)})` : ''},
            son historique, ses recharges et retraits, ses campagnes et ses commissions de
            parrainage seront supprimés. Ses filleuls restent inscrits, sans parrain.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button type="button" className="btn-ghost" onClick={onClose}>
            Annuler
          </button>
          <button
            type="button"
            className="btn-primary bg-rose-600 text-white hover:bg-rose-500"
            onClick={confirmDelete}
            disabled={busy || apiLoading}
          >
            <Icon name="trash" size={15} />
            {busy ? 'Suppression…' : 'Supprimer'}
          </button>
        </div>
      </div>
    </Modal>
  )
}
