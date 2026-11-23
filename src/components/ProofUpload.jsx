import { useId, useRef } from 'react'
import Icon from './Icon'

export default function ProofUpload({
  value,
  onChange,
  onFileChange,
  onError,
  label = 'Preuve',
  emptyText = 'Ajouter la capture',
}) {
  const inputRef = useRef(null)
  const inputId = useId()

  function handleFile(event) {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      onError?.('La preuve doit être une image (capture d’écran).')
      return
    }
    if (value) URL.revokeObjectURL(value)
    onFileChange?.(file)
    onChange(URL.createObjectURL(file))
  }

  function remove() {
    if (value) URL.revokeObjectURL(value)
    onFileChange?.(null)
    onChange('')
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div>
      <p className="mb-2 text-xs text-slate-400">{label}</p>

      {value ? (
        <div className="flex items-center gap-3 rounded-xl border border-line bg-ink-950/60 p-2">
          <img
            src={value}
            alt="Aperçu de la preuve"
            className="h-14 w-14 rounded-lg object-cover"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-money">Capture ajoutée</p>
            <p className="text-[11px] text-slate-500">Elle sera vérifiée avant validation.</p>
          </div>
          <button
            type="button"
            onClick={remove}
            className="rounded-lg border border-line p-1.5 text-slate-400 transition hover:border-rose-400/40 hover:text-rose-400"
            aria-label="Retirer la preuve"
          >
            <Icon name="close" size={14} />
          </button>
        </div>
      ) : (
        <label htmlFor={inputId} className="btn-ghost w-full cursor-pointer">
          <Icon name="camera" size={16} />
          {emptyText}
        </label>
      )}

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFile}
      />
    </div>
  )
}
