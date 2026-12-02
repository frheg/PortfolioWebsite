// One-line setting for the pause menu: label left, segmented buttons right.
export default function ExploreSegmented({ label, hint, ariaLabel, options, value, onChange }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/20 px-3 py-2">
      <span className="text-left text-[0.62rem] uppercase tracking-[0.18em] text-cyan-100/70">
        {label}
        {hint ? <span className="ml-1.5 hidden text-cyan-100/35 md:inline phone:hidden">{hint}</span> : null}
      </span>
      <div className="flex gap-1" role="radiogroup" aria-label={ariaLabel ?? label}>
        {options.map(({ id, label: text }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={value === id}
            onClick={() => onChange(id)}
            className={`rounded-lg border px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.14em] transition active:scale-95 ${
              value === id
                ? 'border-cyan-300/50 bg-cyan-400/15 text-cyan-100'
                : 'border-white/10 bg-white/5 text-cyan-100/60 hover:border-cyan-300/30'
            }`}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  )
}
