'use client'

import { Download } from 'lucide-react'
import Button from '../../../../components/Button.jsx'
import Card from '../../../../components/Card.jsx'
import Pesan from '../../../../components/Pesan.jsx'
import { useSimpan } from '../../../../hooks/useSimpan.js'
import { buatCsv, downloadCsv } from '../../../../lib/csv.js'
import { createClient } from '../../../../lib/supabase/client.js'
import { formatDurasi, formatTanggal, namaBulan, tanggalWIB } from '../../../../lib/waktu.js'
import { formatRupiah } from '../../../../lib/uang.js'

// Kolom file Excel/CSV: [judul, cara ngambil nilainya dari 1 baris]
const kolomCsv = [
  ['Nama', (g) => g.nama],
  ['Hadir', (g) => g.hari_hadir],
  ['Telat (hari)', (g) => g.hari_telat],
  ['Sakit/cuti', (g) => g.hari_izin_dibayar],
  ['Izin', (g) => g.hari_izin],
  ['Alpha', (g) => g.hari_alpha],
  ['Telat (menit)', (g) => g.menit_telat],
  ['Lembur disetujui (menit)', (g) => g.menit_lembur],
  ['Upah pokok', (g) => Number(g.gaji_pokok)],
  ['Potongan telat', (g) => Number(g.potongan_telat)],
  ['Upah lembur', (g) => Number(g.upah_lembur)],
  ['Total', (g) => Number(g.total)],
]

export default function GajiAdminView({ bulan, berjalan, hitungan, slip }) {
  const { loading, pesan, simpan } = useSimpan()
  const total = hitungan.reduce((jumlah, g) => jumlah + Number(g.total), 0)
  const lemburPending = hitungan.reduce((jumlah, g) => jumlah + g.menit_lembur_pending, 0)

  // Slip yang udah ditutup beda sama hitungan terbaru = ada absen/lembur yang berubah sesudahnya
  const basi = slip.filter((s) => {
    const terbaru = hitungan.find((g) => g.karyawan_id === s.karyawan_id)
    return terbaru && Number(terbaru.total) !== Number(s.total)
  }).length

  function tutup() {
    const peringatan = berjalan ? 'Bulan ini belum selesai, jadi angkanya masih sementara. ' : ''
    if (!window.confirm(`${peringatan}Simpan slip ${namaBulan(bulan)} buat ${hitungan.length} karyawan?`)) return
    simpan(() => createClient().rpc('tutup_payroll', { p_periode: bulan }), 'Slip tersimpan, karyawan bisa lihat.')
  }

  return (
    <>
      <div className="rounded-3xl bg-ink p-6 text-white">
        <p className="text-sm text-white/60">Total {hitungan.length} karyawan</p>
        <p className="mt-1 text-4xl font-extrabold tracking-tight">{formatRupiah(total)}</p>
        <p className="mt-3 text-sm text-white/60">
          {slip.length > 0 ? `Slip ditutup ${formatTanggal(tanggalWIB(slip[0].created_at))}` : 'Slip belum ditutup'}
        </p>
        {basi > 0 && <p className="mt-1 text-sm text-accent-soft">{basi} slip beda sama hitungan terbaru. Tutup ulang biar sama.</p>}
        {lemburPending > 0 && <p className="mt-1 text-sm text-accent-soft">{formatDurasi(lemburPending)} lembur belum diputus, belum kehitung.</p>}
      </div>

      <Pesan pesan={pesan} />
      <Button onClick={tutup} disabled={loading}>{loading ? 'Ngitung...' : slip.length > 0 ? 'Tutup ulang slip gaji' : 'Tutup slip gaji'}</Button>
      <Button variant="outline" onClick={() => downloadCsv(`rekap-hadir-${bulan}.csv`, buatCsv(kolomCsv, hitungan))}>
        <Download size={18} /> Export Excel (CSV)
      </Button>

      <div className="flex flex-col gap-2">
        {hitungan.map((g) => (
          <Card key={g.karyawan_id} className="!p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 truncate font-semibold">{g.nama}</p>
              <p className="shrink-0 font-bold">{formatRupiah(g.total)}</p>
            </div>
            <p className="mt-1 text-xs text-muted">
              {g.hari_hadir} hadir · {g.hari_izin_dibayar} sakit/cuti · {g.hari_izin} izin · {g.hari_alpha} alpha
            </p>
            <p className="text-xs text-muted">
              Pokok {formatRupiah(g.gaji_pokok)} · telat −{formatRupiah(g.potongan_telat)} · lembur +{formatRupiah(g.upah_lembur)}
            </p>
          </Card>
        ))}
      </div>
    </>
  )
}
