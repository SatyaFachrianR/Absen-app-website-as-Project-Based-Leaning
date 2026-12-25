'use client'

import { useState } from 'react'
import Card from '../../../components/Card.jsx'
import StatusBadge from '../../../components/StatusBadge.jsx'
import { formatDurasi, formatJam, formatTanggal } from '../../../lib/waktu.js'
import { hitungMenitKerja } from '../../../lib/rekap.js'
import { harianBulanIni } from '../../../lib/harian.js'

const filterList = ['semua', 'hadir', 'telat', 'izin', 'alpha', 'lembur']

// Aturan tiap filter. Object berisi function: kunci = nama filter, nilai = cara nyaringnya.
const aturanFilter = {
  semua: () => true,
  hadir: (h) => h.status === 'hadir',
  telat: (h) => h.status === 'telat',
  izin: (h) => h.status === 'izin',
  alpha: (h) => h.status === 'alpha',
  lembur: (h) => h.absen?.menit_lembur > 0,
}

export default function RiwayatView({ profil, absensi, pengajuan, bulan, filterAwal }) {
  const [filter, setFilter] = useState(filterList.includes(filterAwal) ? filterAwal : 'semua')

  // Daftar harian: tiap hari kerja bulan ini jadi hadir/telat/izin/alpha
  const harian = harianBulanIni({ profil, absensi, pengajuan })

  // .filter() = saring array. Datanya udah ada di browser,
  // jadi ganti filter nggak perlu minta ke database lagi.
  const dataTampil = harian.filter(aturanFilter[filter])

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-2xl font-extrabold">Riwayat Absen</h1>
        <p className="capitalize text-muted">{bulan}</p>
      </header>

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
        {dataTampil.map((h) => {
          const r = h.absen // undefined kalau hari izin/alpha
          const menitKerja = hitungMenitKerja(r)
          return (
            <Card key={h.tanggal} className="!p-4">
              <div className="flex items-center justify-between">
                <p className="font-bold">{formatTanggal(h.tanggal)}</p>
                <StatusBadge status={h.status} />
              </div>

              {r ? (
                <>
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
                </>
              ) : (
                <p className="mt-2 text-sm text-muted">
                  {h.status === 'izin' ? `Izin disetujui (${h.jenis})` : 'Hari kerja tanpa absen & tanpa izin'}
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
