export function formatDateTime(isoDate) {
  if (!isoDate) return '—'
  return new Date(isoDate).toLocaleString('fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function StatusChip({ status }) {
  const tone =
    status === 'Validé'
      ? 'border-money/30 text-money'
      : status === 'Refusé'
        ? 'border-rose-500/30 text-rose-400'
        : 'border-gold/30 text-gold'
  return <span className={`chip ${tone}`}>{status}</span>
}
