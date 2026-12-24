'use client'

import { useState } from 'react'
import Card from '../../../components/Card.jsx'
import StatusBadge from '../../../components/StatusBadge.jsx'
import { formatDurasi, formatJam, formatTanggal } from '../../../lib/waktu.js'
import { hitungMenitKerja } from '../../../lib/rekap.js'

const filterList = ['semua', 'hadir', 'telat']

export default function RiwayatView({ absensi, bulan }) {
  const [filter, setFilter] = useState('semua')

  // .filter() = saring array, cuma ambil yang statusnya cocok.
  // Datanya udah ada di browser, jadi ganti filter nggak perlu minta ke database lagi.
  const dataTampil = filter === 'semua' ? absensi : absensi.filter((r) => r.status === filter)

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-2xl font-extrabold">Riwayat Absen</h1>
        <p className="capitalize text-muted">{bulan}</p>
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
        {dataTampil.map((r) => {
          const menitKerja = hitungMenitKerja(r)
          return (
            <Card key={r.id} className="!p-4">
              <div className="flex items-center justify-between">
                <p className="font-bold">{formatTanggal(r.tanggal)}</p>
                <StatusBadge status={r.status} />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-3 border-t border-line pt-3 text-sm">
                <div>
                  <p className="text-muted">Masuk</p>
                  <p className="font-semibold">{formatJam(r.jam_masuk)}</p>
                </div>
                <div>
                  <p className="text-muted">Pulang</p>
                  <p className="font-semibold">{formatJam(r.jam_pulang)}</p>
                </div>
                <div>
                  <p className="text-muted">Kerja</p>
                  <p className="font-semibold">{menitKerja > 0 ? formatDurasi(menitKerja) : '–'}</p>
                </div>
              </div>
              {(r.menit_telat > 0 || r.menit_lembur > 0) && (
                <p className="mt-2 text-xs text-muted">
                  {r.menit_telat > 0 && `Telat ${r.menit_telat} mnt`}
                  {r.menit_telat > 0 && r.menit_lembur > 0 && ' · '}
                  {r.menit_lembur > 0 && `Lembur ${r.menit_lembur} mnt`}
                </p>
              )}
            </Card>
          )
        })}

        {/* Kalau hasil filter kosong */}
        {dataTampil.length === 0 && (
          <p className="py-10 text-center text-muted">Belum ada data.</p>
        )}
      </div>
    </div>
  )
}
