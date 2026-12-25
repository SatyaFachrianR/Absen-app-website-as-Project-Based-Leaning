const gaya = 'w-full min-w-0 rounded-2xl border border-line bg-surface px-4 py-3 text-fg outline-none placeholder:text-muted focus:border-accent-fg'

// Kotak isian + labelnya. Dikasih children (<option>) -> jadi <select>, kalau nggak -> <input>.
export default function Isian({ label, children, className = '', ...rest }) {
  return (
    <label className={`flex min-w-0 flex-col gap-1 text-sm text-muted ${className}`}>
      {label}
      {children ? <select className={gaya} {...rest}>{children}</select> : <input className={gaya} {...rest} />}
    </label>
  )
}
