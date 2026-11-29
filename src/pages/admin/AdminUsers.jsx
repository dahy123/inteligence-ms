import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../../contexts/AppContext'
import { formatAriary, formatDate } from '../../lib/format'
import Icon from '../../components/Icon'
import DeleteUserModal from './DeleteUserModal'

const FILTERS = [
  ['all', 'Tous'],
  ['member', 'Membres'],
  ['vip', 'VIP actifs'],
  ['admin', 'Admins'],
]

export function RoleChips({ user }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      {user.role === 'admin' && <span className="chip border-money/30 text-money">Admin</span>}
      {user.vipActive ? (
        <span className="chip border-gold/30 text-gold">
          <Icon name="crown" size={11} />V{user.vipLevel}
        </span>
      ) : (
        user.role !== 'admin' && <span className="chip">Gratuit</span>
      )}
    </span>
  )
}

export default function AdminUsers() {
  const { apiRequest, showToast } = useApp()
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [toDelete, setToDelete] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [isDeleting, setIsDeleting] = useState(false)

  // Wait for a pause in typing before querying the API.
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim())
      setPage(1)
    }, 350)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    const params = new URLSearchParams({ search: query, filter, page: String(page) })
    apiRequest(`/api/admin/users?${params}`)
      .then((next) => !cancelled && setData(next))
      .catch((error) => !cancelled && showToast(error.message, 'error'))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, filter, page, reloadKey])

  function handleDeleted() {
    setToDelete(null)
    setIsDeleting(true)
    // Last row of a page gone: step back so the list is not empty.
    if (data?.users.length === 1 && page > 1) setPage((value) => value - 1)
    else setReloadKey((value) => value + 1)
    setIsDeleting(false)
  }

  function deleteButton(user) {
    if (user.role === 'admin') return null
    return (
      <button
        type="button"
        onClick={() => setToDelete(user)}
        className="rounded-lg border border-line p-2 text-slate-400 transition hover:border-rose-400/40 hover:text-rose-400"
        aria-label={`Supprimer ${user.name}`}
        title="Supprimer"
        disabled={toDelete?.id === user.id || isDeleting}
      >
        <Icon name="trash" size={15} />
        {isDeleting && <span className="inline-block animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full ml-2" />}
      </button>
    )
  }

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1

  return (
    <div className="space-y-5 animate-rise">
      <div>
        <p className="section-title">Administration</p>
        <h1 className="mt-1 text-xl font-bold text-white">Utilisateurs</h1>
        <p className="mt-1 text-xs text-slate-400">
          {data ? `${data.total} compte(s)` : 'Chargement…'}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setFilter(id)
              setPage(1)
            }}
            className={`chip ${filter === id ? 'border-gold/40 text-gold' : ''}`}
          >
            {label}
          </button>
        ))}
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Nom, e-mail, téléphone, code d’invitation…"
          className="field w-full py-2 sm:ml-auto sm:w-80"
          aria-label="Rechercher un utilisateur"
        />
      </div>

      {!data ? (
        <p className="py-10 text-center text-sm text-slate-400">Chargement…</p>
      ) : data.users.length === 0 ? (
        <p className="card py-10 text-center text-sm text-slate-400">Aucun utilisateur trouvé.</p>
      ) : (
        <>
          {/* Desktop table */}
          <div className={`hidden overflow-x-auto rounded-2xl border border-line bg-ink-900/70 lg:block ${loading ? 'opacity-60' : ''}`}>
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-[11px] uppercase tracking-[0.12em] text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Utilisateur</th>
                  <th className="px-4 py-3 font-semibold">Téléphone</th>
                  <th className="px-4 py-3 font-semibold">Statut</th>
                  <th className="px-4 py-3 text-right font-semibold">Solde</th>
                  <th className="px-4 py-3 text-right font-semibold">Gains</th>
                  <th className="px-4 py-3 text-right font-semibold">Retiré</th>
                  <th className="px-4 py-3 text-right font-semibold">Filleuls</th>
                  <th className="px-4 py-3 font-semibold">Inscrit le</th>
                  <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line/60">
                {data.users.map((user) => (
                  <tr key={user.id} className="transition hover:bg-ink-800/50">
                    <td className="px-4 py-3">
                      <Link to={`/admin/utilisateurs/${user.id}`} className="block hover:text-gold">
                        <span className="block font-semibold text-slate-100">{user.name}</span>
                        <span className="block text-xs text-slate-400">{user.email || 'Membre · connexion par téléphone'}</span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-300">{user.phone || '—'}</td>
                    <td className="px-4 py-3"><RoleChips user={user} /></td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-100">{formatAriary(user.balance)}</td>
                    <td className="px-4 py-3 text-right text-money">{formatAriary(user.totalEarned)}</td>
                    <td className="px-4 py-3 text-right text-slate-300">{formatAriary(user.totalWithdrawn)}</td>
                    <td className="px-4 py-3 text-right text-slate-300">{user.referrals}</td>
                    <td className="px-4 py-3 text-xs text-slate-400">{formatDate(user.joinedAt)}</td>
                    <td className="px-4 py-3 text-right">{deleteButton(user)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className={`space-y-2 lg:hidden ${loading ? 'opacity-60' : ''}`}>
            {data.users.map((user) => (
              <div key={user.id} className="card flex items-center gap-2 transition hover:border-gold/40">
              <Link
                to={`/admin/utilisateurs/${user.id}`}
                className="flex min-w-0 flex-1 items-center gap-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-100">{user.name}</p>
                  <p className="truncate text-xs text-slate-400">{user.email || user.phone}</p>
                  <div className="mt-1.5"><RoleChips user={user} /></div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-slate-100">{formatAriary(user.balance)}</p>
                  <p className="text-[11px] text-slate-500">{formatDate(user.joinedAt)}</p>
                </div>
                <Icon name="chevron" size={15} className="text-slate-500" />
              </Link>
              {deleteButton(user)}
              </div>
            ))}
          </div>

          {pages > 1 && (
            <div className="flex items-center justify-center gap-3 text-sm">
              <button
                type="button"
                className="btn-ghost px-3 py-2"
                disabled={page <= 1 || loading}
                onClick={() => setPage((value) => value - 1)}
              >
                Précédent
              </button>
              <span className="text-slate-400">
                Page {page} / {pages}
              </span>
              <button
                type="button"
                className="btn-ghost px-3 py-2"
                disabled={page >= pages || loading}
                onClick={() => setPage((value) => value + 1)}
              >
                Suivant
              </button>
            </div>
          )}
        </>
      )}

      {toDelete && (
        <DeleteUserModal user={toDelete} onClose={() => setToDelete(null)} onDeleted={handleDeleted} />
      )}
    </div>
  )
}
