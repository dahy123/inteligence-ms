import { FAQ_ENTRIES } from '../data/faq'
import Icon from '../components/Icon'

export default function Faq() {
  return (
    <div className="space-y-6 animate-rise">
      <section>
        <h1 className="text-xl font-bold text-white">Questions fréquentes</h1>
        <p className="mt-1 text-sm text-slate-400">
          Tout ce qu’il faut savoir sur le capital, les tâches et les VIP.
        </p>
      </section>

      <div className="space-y-2">
        {FAQ_ENTRIES.map((entry) => (
          <details
            key={entry.question}
            className="group rounded-2xl border border-line bg-ink-900/70 p-4"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold text-slate-100 [&::-webkit-details-marker]:hidden">
              {entry.question}
              <Icon
                name="chevron"
                size={16}
                className="shrink-0 text-slate-500 transition group-open:rotate-90"
              />
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">{entry.answer}</p>
          </details>
        ))}
      </div>

      <section className="card">
        <h2 className="text-sm font-semibold text-white">Besoin d’aide ?</h2>
        <p className="mt-1 text-xs text-slate-400">
          Écrivez à l’équipe depuis la page Profil. Une réponse est envoyée sous 24 h ouvrées.
        </p>
      </section>
    </div>
  )
}
