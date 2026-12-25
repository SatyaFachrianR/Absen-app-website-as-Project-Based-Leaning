import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { bulanIni, geserBulan, namaBulan } from '../lib/waktu.js'

// Navigasi bulan: ‹ Desember 2026 ›
// Bulannya disimpen di alamat (?bulan=2026-12), bukan di state.
// Jadi bisa di-refresh, di-bookmark, dan server langsung tau data bulan mana yang diambil.
export default function PilihBulan({ alamat, bulan }) {
  const paling = bulan >= bulanIni() // nggak bisa maju ke masa depan
  const gaya = 'grid h-10 w-10 place-items-center rounded-full border border-line bg-surface'
  return (
    <div className="flex items-center justify-between">
      <Link href={`${alamat}?bulan=${geserBulan(bulan, -1)}`} aria-label="Bulan sebelumnya" className={gaya}>
        <ChevronLeft size={18} />
      </Link>
      <p className="font-bold capitalize">{namaBulan(bulan)}</p>
      {paling ? (
        <span className={`${gaya} opacity-30`}><ChevronRight size={18} /></span>
      ) : (
        <Link href={`${alamat}?bulan=${geserBulan(bulan, 1)}`} aria-label="Bulan berikutnya" className={gaya}>
          <ChevronRight size={18} />
        </Link>
      )}
    </div>
  )
}
