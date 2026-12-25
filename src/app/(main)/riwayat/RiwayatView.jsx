'use client'

import { useState } from 'react'
import KartuHari from '../../../components/KartuHari.jsx'
import PilihBulan from '../../../components/PilihBulan.jsx'

const filterList = ['semua', 'hadir', 'telat', 'izin', 'alpha', 'libur', 'lembur']

// Filter = status, kecuali 2 yang khusus ini
function cocok(h, filter) {
  if (filter === 'semua') return true
  if (filter === 'lembur') return h.menit_lembur > 0
  return h.status === filter
}

export default function RiwayatView({ harian, bulan, filterAwal }) {
  const [filter, setFilter] = useState(filterList.includes(filterAwal) ? filterAwal : 'semua')

  // .filter() = saring array. Datanya udah ada di browser,
  // jadi ganti filter nggak perlu minta ke database lagi.
  const dataTampil = harian.filter((h) => cocok(h, filter))

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-extrabold">Riwayat Absen</h1>
      <PilihBulan alamat="/riwayat" bulan={bulan} />

      {/* Tombol filter */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {filterList.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold capitalize transition ${
              filter === f ? 'bg-fg text-bg' : 'border border-line bg-surface text-muted'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3">
        {dataTampil.map((h) => <KartuHari key={h.tanggal} h={h} />)}
        {dataTampil.length === 0 && <p className="py-10 text-center text-muted">Belum ada data.</p>}
      </div>
    </div>
  )
}
