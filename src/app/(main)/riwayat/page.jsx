'use client'

import { useState } from 'react'
import Card from '../../../components/Card.jsx'
import StatusBadge from '../../../components/StatusBadge.jsx'
import { riwayat } from '../../../data/dummy.js'

const filterList = ['semua', 'hadir', 'telat', 'izin']

export default function Riwayat() {
  const [filter, setFilter] = useState('semua')

  // .filter() = saring array, cuma ambil yang statusnya cocok
  const dataTampil = filter === 'semua' ? riwayat : riwayat.filter((r) => r.status === filter)

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-2xl font-extrabold">Riwayat Absen</h1>
        <p className="text-muted">Desember 2026</p>
      </header>

      {/* Tombol filter */}
      <div className="flex gap-2 overflow-x-auto">
        {filterList.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-4 py-2 text-sm font-semibold capitalize transition ${
              filter === f ? 'bg-fg text-bg' : 'border border-line bg-surface text-muted'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3">
        {dataTampil.map((r) => (
          <Card key={r.id} className="!p-4">
            <div className="flex items-center justify-between">
              <p className="font-bold">{r.tanggal}</p>
              <StatusBadge status={r.status} />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 border-t border-line pt-3 text-sm">
              <div>
                <p className="text-muted">Masuk</p>
                <p className="font-semibold">{r.masuk ?? '--:--'}</p>
              </div>
              <div>
                <p className="text-muted">Pulang</p>
                <p className="font-semibold">{r.pulang ?? '--:--'}</p>
              </div>
            </div>
          </Card>
        ))}

        {/* Kalau hasil filter kosong */}
        {dataTampil.length === 0 && (
          <p className="py-10 text-center text-muted">Belum ada data.</p>
        )}
      </div>
    </div>
  )
}
