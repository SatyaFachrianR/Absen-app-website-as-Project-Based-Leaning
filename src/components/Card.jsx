// Kotak/kartu dasar. Semua kartu di app pakai ini biar seragam.
export default function Card({ children, className = '' }) {
  return (
    <div className={`rounded-3xl border border-line bg-surface p-5 ${className}`}>
      {children}
    </div>
  )
}
