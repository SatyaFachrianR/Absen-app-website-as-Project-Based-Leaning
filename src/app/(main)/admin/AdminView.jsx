'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, X } from 'lucide-react'
import Card from '../../../components/Card.jsx'
import StatusBadge from '../../../components/StatusBadge.jsx'
import { createClient } from '../../../lib/supabase/client.js'
import { formatJam, formatJamShift, formatTanggal } from '../../../lib/waktu.js'
import { hitungJumlahHari } from '../../../lib/rekap.js'

export default function AdminView({ kehadiran, pengajuan }) {
  const router = useRouter()
  const [prosesId, setProsesId] = useState(null) // id pengajuan yang lagi diproses
  const [pesanError, setPesanError] = useState('')

  // absensi dari query berbentuk array (0 atau 1 isi), ambil yang pertama
  const daftar = kehadiran.map((k) => ({ ...k, absen: k.absensi[0] ?? null }))
  const jumlahMasuk = daftar.filter((k) => k.absen).length
  const jumlahTelat = daftar.filter((k) => k.absen?.status === 'telat').length

  const menunggu = pengajuan.filter((p) => p.status === 'pending')
  const selesai = pengajuan.filter((p) => p.status !== 'pending').slice(0, 10)

  // Setujui / tolak 1 pengajuan
  async function putuskan(id, status) {
    setPesanError('')
    setProsesId(id)
    const supabase = createClient()
    // .select('id') = minta database balikin baris yang berubah.
    // Kalau RLS nolak, update-nya nggak error tapi 0 baris -> kita cek manual.
    const { data, error } = await supabase.from('pengajuan').update({ status }).eq('id', id).select('id')
    setProsesId(null)

    if (error || data.length === 0) {
      setPesanError('Gagal nyimpen keputusan: ' + (error?.message ?? 'kamu bukan admin'))
      return
    }
    router.refresh() // ambil ulang data dari server
  }

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-2xl font-extrabold">Admin</h1>
        <p className="text-muted">Kehadiran hari ini & pengajuan karyawan</p>
      </header>

      {/* Ringkasan hari ini */}
      <div className="grid grid-cols-3 gap-3 text-center">
        <Card className="!p-4">
          <p className="text-2xl font-extrabold">{jumlahMasuk}</p>
          <p className="text-xs text-muted">Udah masuk</p>
        </Card>
        <Card className="!p-4">
          <p className="text-2xl font-extrabold">{jumlahTelat}</p>
          <p className="text-xs text-muted">Telat</p>
        </Card>
        <Card className="!p-4">
          <p className="text-2xl font-extrabold">{daftar.length - jumlahMasuk}</p>
          <p className="text-xs text-muted">Belum absen</p>
        </Card>
      </div>

      {/* Daftar karyawan hari ini */}
      <Card className="flex flex-col divide-y divide-line !p-0">
        {daftar.map((k) => (
          <div key={k.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate font-semibold">{k.nama}</p>
              <p className="text-xs text-muted">
                {k.shift ? `${k.shift.nama} · ${formatJamShift(k.shift.jam_masuk)}` : 'Tanpa shift'}
                {k.absen && ` · masuk ${formatJam(k.absen.jam_masuk)}`}
                {k.absen?.jam_pulang && ` · pulang ${formatJam(k.absen.jam_pulang)}`}
              </p>
            </div>
            {k.absen ? (
              <StatusBadge status={k.absen.status} />
            ) : (
              <span className="rounded-full border border-line px-3 py-1 text-xs font-bold text-muted">belum</span>
            )}
          </div>
        ))}
      </Card>

      {/* Pengajuan menunggu */}
      <div>
        <p className="mb-3 font-bold">Menunggu persetujuan ({menunggu.length})</p>
        {pesanError && <p className="mb-3 text-sm font-semibold text-red-500">{pesanError}</p>}
        <div className="flex flex-col gap-2">
          {menunggu.map((p) => (
            <Card key={p.id} className="!p-4">
              <div className="flex items-center justify-between">
                <p className="font-semibold">{p.karyawan?.nama}</p>
                <span className="text-sm capitalize text-muted">
                  {p.jenis} · {hitungJumlahHari(p.tgl_mulai, p.tgl_selesai)} hari
                </span>
              </div>
              <p className="mt-1 text-sm text-muted">
                {formatTanggal(p.tgl_mulai)}{p.tgl_selesai !== p.tgl_mulai && ` – ${formatTanggal(p.tgl_selesai)}`}
              </p>
              {p.alasan && <p className="mt-2 text-sm">{p.alasan}</p>}
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  onClick={() => putuskan(p.id, 'tolak')}
                  disabled={prosesId === p.id}
                  className="flex items-center justify-center gap-1 rounded-xl border border-line py-2 text-sm font-semibold text-red-500 hover:bg-red-500/10 disabled:opacity-50"
                >
                  <X size={16} /> Tolak
                </button>
                <button
                  onClick={() => putuskan(p.id, 'ok')}
                  disabled={prosesId === p.id}
                  className="flex items-center justify-center gap-1 rounded-xl bg-accent py-2 text-sm font-semibold text-on-accent disabled:opacity-50"
                >
                  <Check size={16} /> Setujui
                </button>
              </div>
            </Card>
          ))}
          {menunggu.length === 0 && <p className="py-4 text-center text-sm text-muted">Nggak ada pengajuan yang nunggu.</p>}
        </div>
      </div>

      {/* Riwayat keputusan */}
      {selesai.length > 0 && (
        <div>
          <p className="mb-3 font-bold">Udah diputus</p>
          <div className="flex flex-col gap-2">
            {selesai.map((p) => (
              <Card key={p.id} className="flex items-center justify-between !p-4">
                <div>
                  <p className="font-semibold">{p.karyawan?.nama}</p>
                  <p className="text-xs capitalize text-muted">{p.jenis} · {formatTanggal(p.tgl_mulai)}</p>
                </div>
                <StatusBadge status={p.status} />
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
