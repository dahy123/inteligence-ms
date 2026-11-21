export function formatAriary(amount) {
  const value = Number(amount) || 0
  const text = value.toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ')
  return `${text} Ar`
}

export function formatDate(isoDate) {
  if (!isoDate) return '—'
  return new Date(isoDate).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function daysLeft(isoDate) {
  if (!isoDate) return 0
  const diff = new Date(isoDate).getTime() - Date.now()
  return Math.max(0, Math.ceil(diff / 86400000))
}
