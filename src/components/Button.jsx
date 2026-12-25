// Komponen Button yang bisa dipakai ulang.
// "variant" = gaya tombol: 'primary' (burgundy), 'outline' (garis), 'ghost' (polos)
// "...rest" = semua props lain (onClick, type, dll) diterusin ke <button>
export default function Button({ children, variant = 'primary', className = '', ...rest }) {
  const gaya = {
    primary: 'bg-accent text-on-accent hover:brightness-95',
    outline: 'border border-line text-fg hover:bg-surface',
    ghost: 'text-fg hover:bg-surface',
  }

  return (
    <button
      className={`flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-4 font-semibold transition active:scale-[0.98] disabled:opacity-50 ${gaya[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}
