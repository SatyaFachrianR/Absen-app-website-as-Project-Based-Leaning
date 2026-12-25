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
function TombolKeputusan({ loading, onPutus, setuju = 'Setujui' }) {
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
        <Check size={16} /> {setuju}
      </button>
    </div>
  )
}

export default function AdminView({ kehadiran: daftar, pengajuan, lembur, offline }) {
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
  const putusOffline = (id, status) =>
    simpan(() => createClient().rpc('putuskan_offline', { p_id: id, p_status: status }), 'Absen offline udah diputus.')

  // Bucket-nya private, jadi fotonya cuma bisa dibuka lewat alamat sementara (signed URL, 60 detik).
  // Tab dibuka SEBELUM await: kalau sesudah, browser nganggep popup dan diblokir.
  async function bukaSurat(path) {
    const tab = window.open('', '_blank')
    const { data } = await createClient().storage.from('surat-dokter').createSignedUrl(path, 60)
    if (data && tab) tab.location.href = data.signedUrl
    else tab?.close()
  }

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
              {p.jenis === 'sakit' && (p.surat_path
                ? <button onClick={() => bukaSurat(p.surat_path)} className="mt-2 text-sm font-semibold text-accent-fg">Lihat surat dokter</button>
                : <p className="mt-2 text-xs text-muted">Tanpa surat dokter</p>)}
              <TombolKeputusan loading={loading} onPutus={(status) => putusPengajuan(p.id, status)} />
            </Card>
          ))}
          {menunggu.length === 0 && <p className="py-4 text-center text-sm text-muted">Nggak ada pengajuan yang nunggu.</p>}
        </div>
      </div>

      {/* Absen offline: jamnya dari HP, jadi dicek dulu. Nggak ada isinya -> nggak ditampilin */}
      {offline.length > 0 && (
        <div>
          <p className="mb-1 font-bold">Absen offline ({offline.length})</p>
          <p className="mb-3 text-sm text-muted">Ditolak = jam masuknya jadi jam waktu datanya nyampe server.</p>
          <div className="flex flex-col gap-2">
            {offline.map((o) => (
              <Card key={o.id} className="!p-4">
                <p className="font-semibold">{o.karyawan?.nama}</p>
                <p className="mt-1 text-sm text-muted">
                  {formatTanggal(o.tanggal)} · ngaku masuk {formatJam(o.jam_masuk)} · nyampe server {formatJam(o.masuk_diterima_pada)}
                </p>
                {Math.abs(o.masuk_selisih_hp_menit) >= 3 && (
                  <p className="mt-1 text-sm font-semibold text-amber-500">Jam HP-nya meleset {Math.abs(o.masuk_selisih_hp_menit)} menit (udah dikoreksi)</p>
                )}
                <TombolKeputusan loading={loading} setuju="Percaya" onPutus={(status) => putusOffline(o.id, status)} />
              </Card>
            ))}
          </div>
        </div>
      )}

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
