'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Camera, CalendarDays, Send } from 'lucide-react'
import Button from '../../../components/Button.jsx'
import Card from '../../../components/Card.jsx'
import StatusBadge from '../../../components/StatusBadge.jsx'
import { createClient } from '../../../lib/supabase/client.js'
import { formatTanggal, tanggalHariIni } from '../../../lib/waktu.js'
import { hitungJumlahHari } from '../../../lib/rekap.js'
import { kecilinFoto } from '../../../lib/foto.js'

const daftarJenis = ['izin', 'sakit', 'cuti']

// Cek isi form SEBELUM dikirim. Balikin teks error, atau '' kalau aman.
// Dipisah jadi function sendiri biar gampang dibaca & dites.
function cekForm({ tglMulai, tglSelesai, alasan }) {
  if (!tglMulai || !tglSelesai) return 'Tanggal mulai & selesai wajib diisi.'
  if (tglSelesai < tglMulai) return 'Tanggal selesai nggak boleh sebelum tanggal mulai.'
  if (alasan.trim().length < 5) return 'Alasan minimal 5 huruf.'
  return ''
}

export default function PengajuanView({ userId, pengajuan, sisaCuti, jenisAwal }) {
  const router = useRouter()
  const hariIni = tanggalHariIni()

  // Isi form
  const [jenis, setJenis] = useState(daftarJenis.includes(jenisAwal) ? jenisAwal : 'izin')
  const [tglMulai, setTglMulai] = useState(hariIni)
  const [tglSelesai, setTglSelesai] = useState(hariIni)
  const [alasan, setAlasan] = useState('')
  const [surat, setSurat] = useState(null) // file foto surat dokter (nggak wajib)

  // Status kirim
  const [pesanError, setPesanError] = useState('')
  const [pesanSukses, setPesanSukses] = useState('')
  const [loading, setLoading] = useState(false)

  // Upload surat dulu (kalau ada), baru simpan pengajuannya. Balikin teks error, atau ''.
  async function kirim() {
    const supabase = createClient()
    const lemari = supabase.storage.from('surat-dokter')
    let suratPath = null

    if (jenis === 'sakit' && surat) {
      try {
        const foto = await kecilinFoto(surat)
        // Nama file acak di folder sendiri. Storage nolak kalau foldernya punya orang lain.
        suratPath = `${userId}/${crypto.randomUUID()}.jpg`
        const { error } = await lemari.upload(suratPath, foto, { contentType: 'image/jpeg' })
        if (error) return error.message
      } catch (e) {
        return e.message
      }
    }

    // Insert langsung ke tabel. Aman karena RLS cuma ngizinin:
    // karyawan_id = diri sendiri DAN status = 'pending' (default dari database)
    const { error } = await supabase.from('pengajuan').insert({
      karyawan_id: userId,
      jenis,
      tgl_mulai: tglMulai,
      tgl_selesai: tglSelesai,
      alasan: alasan.trim(),
      surat_path: suratPath,
    })
    // Pengajuannya gagal -> fotonya dihapus lagi, jangan ninggalin file yatim
    if (error && suratPath) await lemari.remove([suratPath])
    return error?.message ?? ''
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setPesanSukses('')

    const salah = cekForm({ tglMulai, tglSelesai, alasan })
    setPesanError(salah)
    if (salah) return

    setLoading(true)
    const salahKirim = await kirim()
    setLoading(false)
    if (salahKirim) {
      setPesanError('Gagal ngirim: ' + salahKirim)
      return
    }

    setAlasan('')
    setSurat(null)
    setPesanSukses(`Pengajuan ${jenis} terkirim, tunggu disetujui PIC.`)
    router.refresh() // ambil ulang daftar pengajuan dari server
  }

  const lamaHari = tglMulai && tglSelesai && tglSelesai >= tglMulai ? hitungJumlahHari(tglMulai, tglSelesai) : 0

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-2xl font-extrabold">Pengajuan</h1>
        <p className="text-muted">Izin, sakit, atau cuti. Disetujui PIC outlet.</p>
      </header>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Pilih jenis */}
        <div className="grid grid-cols-3 gap-2">
          {daftarJenis.map((j) => (
            <button
              key={j}
              type="button"
              onClick={() => setJenis(j)}
              className={`rounded-2xl py-3 text-sm font-semibold capitalize transition ${
                jenis === j ? 'bg-fg text-bg' : 'border border-line bg-surface text-muted'
              }`}
            >
              {j}
            </button>
          ))}
        </div>

        <p className="text-sm text-muted">
          {jenis === 'cuti' && <>Sisa jatah cuti tahun ini: <b className="text-fg">{sisaCuti} hari kerja</b>. Cuti dibayar.</>}
          {jenis === 'sakit' && 'Sakit yang disetujui tetap dibayar.'}
          {jenis === 'izin' && 'Izin nggak dibayar, tapi nggak dihitung alpha.'}
        </p>

        {/* Tanggal */}
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-sm text-muted">
            Mulai
            <input
              type="date"
              value={tglMulai}
              onChange={(e) => setTglMulai(e.target.value)}
              className="rounded-2xl border border-line bg-surface px-4 py-3 text-fg outline-none focus:border-accent-fg"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm text-muted">
            Selesai
            <input
              type="date"
              value={tglSelesai}
              min={tglMulai}
              onChange={(e) => setTglSelesai(e.target.value)}
              className="rounded-2xl border border-line bg-surface px-4 py-3 text-fg outline-none focus:border-accent-fg"
            />
          </label>
        </div>
        {lamaHari > 0 && (
          <p className="flex items-center gap-2 text-sm text-muted"><CalendarDays size={16} /> {lamaHari} hari</p>
        )}

        {/* Alasan */}
        <textarea
          rows={3}
          placeholder="Alasan (contoh: demam, ada surat dokter)"
          value={alasan}
          onChange={(e) => setAlasan(e.target.value)}
          className="rounded-2xl border border-line bg-surface px-4 py-3 outline-none placeholder:text-muted focus:border-accent-fg"
        />

        {/* Foto surat dokter, cuma buat sakit. capture nggak dipakai: boleh kamera, boleh galeri */}
        {jenis === 'sakit' && (
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-line px-4 py-3 text-sm focus-within:border-accent-fg">
            <Camera size={18} className="shrink-0 text-muted" />
            <span className="min-w-0 flex-1 truncate">{surat ? surat.name : 'Foto surat dokter (kalau ada)'}</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                setSurat(e.target.files[0] ?? null)
                setPesanError('') // error foto sebelumnya udah nggak berlaku
              }}
            />
          </label>
        )}

        {pesanError && <p className="text-sm font-semibold text-red-500">{pesanError}</p>}
        {pesanSukses && <p className="text-sm font-semibold text-fg">✅ {pesanSukses}</p>}

        <Button type="submit" disabled={loading}>
          <Send size={18} /> {loading ? 'Ngirim...' : 'Kirim Pengajuan'}
        </Button>
      </form>

      {/* Daftar pengajuan */}
      <div>
        <p className="mb-3 font-bold">Pengajuan kamu</p>
        <div className="flex flex-col gap-2">
          {pengajuan.map((p) => (
            <Card key={p.id} className="!p-4">
              <div className="flex items-center justify-between">
                <p className="font-semibold capitalize">{p.jenis} · {hitungJumlahHari(p.tgl_mulai, p.tgl_selesai)} hari</p>
                <StatusBadge status={p.status} />
              </div>
              <p className="mt-1 text-sm text-muted">
                {formatTanggal(p.tgl_mulai)}{p.tgl_selesai !== p.tgl_mulai && ` – ${formatTanggal(p.tgl_selesai)}`}
              </p>
              {p.alasan && <p className="mt-2 text-sm">{p.alasan}</p>}
              {p.surat_path && <p className="mt-1 text-xs text-muted">Surat dokter terlampir</p>}
            </Card>
          ))}
          {pengajuan.length === 0 && <p className="py-6 text-center text-sm text-muted">Belum ada pengajuan.</p>}
        </div>
      </div>
    </div>
  )
}
