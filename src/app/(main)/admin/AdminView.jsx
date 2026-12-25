'use client'

import Link from 'next/link'
import { Check, MapPin, X } from 'lucide-react'
import Card from '../../../components/Card.jsx'
import Pesan from '../../../components/Pesan.jsx'
import StatusBadge from '../../../components/StatusBadge.jsx'
import { useSimpan } from '../../../hooks/useSimpan.js'
import { createClient } from '../../../lib/supabase/client.js'
import { formatDurasi, formatJam, formatJamShift, formatTanggal } from '../../../lib/waktu.js'
import { hitungJumlahHari } from '../../../lib/rekap.js'

// Sepasang tombol Tolak / Setujui, dipakai pengajuan & lembur
function TombolKeputusan({ loading, onPutus }) {
  return (
    <div className="mt-3 grid grid-cols-2 gap-2">
      <button
        onClick={() => onPutus('tolak')}
        disabled={loading}
        className="flex items-center justify-center gap-1 rounded-xl border border-line py-2 text-sm font-semibold text-red-500 hover:bg-red-500/10 disabled:opacity-50"
      >
        <X size={16} /> Tolak
      </button>
      <button
        onClick={() => onPutus('ok')}
        disabled={loading}
        className="flex items-center justify-center gap-1 rounded-xl bg-accent py-2 text-sm font-semibold text-on-accent disabled:opacity-50"
      >
        <Check size={16} /> Setujui
      </button>
    </div>
  )
}

export default function AdminView({ kehadiran: daftar, pengajuan, lembur }) {
  const { loading, pesan, simpan } = useSimpan()

  const jumlahMasuk = daftar.filter((k) => k.absen).length
  const jumlahTelat = daftar.filter((k) => k.absen?.status === 'telat').length

  const menunggu = pengajuan.filter((p) => p.status === 'pending')
  const selesai = pengajuan.filter((p) => p.status !== 'pending').slice(0, 10)

  // Setujui / tolak. Database cuma ngasih izin ngubah 1 kolom ini, dan cuma buat admin.
  // .select('id') = minta baris yang berubah dibalikin, biar ketahuan kalau RLS nolak (0 baris).
  const putusPengajuan = (id, status) =>
    simpan(() => createClient().from('pengajuan').update({ status }).eq('id', id).select('id'), 'Keputusan tersimpan.')
  const putusLembur = (id, status) =>
    simpan(() => createClient().from('absensi').update({ lembur_status: status }).eq('id', id).select('id'), 'Keputusan lembur tersimpan.')

  return (
    <div className="flex flex-col gap-5">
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
          <Link key={k.id} href={`/admin/karyawan/${k.id}`} className="flex items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate font-semibold">{k.nama}</p>
              <p className="text-xs text-muted">
                {k.shift ? `${k.shift.nama} · ${formatJamShift(k.shift.jam_masuk)}` : 'Tanpa shift'}
                {k.absen && ` · masuk ${formatJam(k.absen.jam_masuk)}`}
                {k.absen?.jam_pulang && ` · pulang ${formatJam(k.absen.jam_pulang)}`}
              </p>
              {k.absen?.di_luar_radius && (
                <p className="flex items-center gap-1 text-xs font-semibold text-amber-500"><MapPin size={12} /> Di luar radius outlet</p>
              )}
            </div>
            {k.absen ? (
              <StatusBadge status={k.absen.status} />
            ) : (
              <span className="rounded-full border border-line px-3 py-1 text-xs font-bold text-muted">belum</span>
            )}
          </Link>
        ))}
      </Card>

      <Pesan pesan={pesan} />

      {/* Pengajuan menunggu */}
      <div>
        <p className="mb-3 font-bold">Menunggu persetujuan ({menunggu.length})</p>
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
              <TombolKeputusan loading={loading} onPutus={(status) => putusPengajuan(p.id, status)} />
            </Card>
          ))}
          {menunggu.length === 0 && <p className="py-4 text-center text-sm text-muted">Nggak ada pengajuan yang nunggu.</p>}
        </div>
      </div>

      {/* Lembur menunggu: baru dibayar kalau disetujui */}
      <div>
        <p className="mb-3 font-bold">Lembur menunggu ({lembur.length})</p>
        <div className="flex flex-col gap-2">
          {lembur.map((l) => (
            <Card key={l.id} className="!p-4">
              <div className="flex items-center justify-between">
                <p className="font-semibold">{l.karyawan?.nama}</p>
                <span className="text-sm text-muted">{formatDurasi(l.menit_lembur)}</span>
              </div>
              <p className="mt-1 text-sm text-muted">{formatTanggal(l.tanggal)} · pulang {formatJam(l.jam_pulang)}</p>
              <TombolKeputusan loading={loading} onPutus={(status) => putusLembur(l.id, status)} />
            </Card>
          ))}
          {lembur.length === 0 && <p className="py-4 text-center text-sm text-muted">Nggak ada lembur yang nunggu.</p>}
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
