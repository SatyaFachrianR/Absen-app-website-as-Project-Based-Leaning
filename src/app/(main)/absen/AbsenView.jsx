'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2, Clock, LogIn, LogOut, MapPin } from 'lucide-react'
import Button from '../../../components/Button.jsx'
import Card from '../../../components/Card.jsx'
import StatusBadge from '../../../components/StatusBadge.jsx'
import { createClient } from '../../../lib/supabase/client.js'
import { formatDurasi, formatJam, formatJamShift } from '../../../lib/waktu.js'
import { hitungMenitKerja } from '../../../lib/rekap.js'
import { ambilLokasi } from '../../../lib/lokasi.js'
import { tambahAntrean, useAntrean } from '../../../lib/antrean.js'

// Halaman Absen.
// Jam, telat, lembur & jarak ke outlet dihitung di DATABASE (function absen_masuk / absen_pulang),
// bukan di sini, biar nggak bisa dicurangi dari HP. Yang dikirim dari sini cuma koordinat.
export default function AbsenView({ profil, status }) {
  const { absen: absenHariIni, shift, libur, hari_kerja: hariKerja } = status
  const router = useRouter()
  const [hasil, setHasil] = useState(null)        // { jenis, baris } setelah sukses
  const [pesanError, setPesanError] = useState('')
  const [loading, setLoading] = useState('') // '' | 'lokasi' | 'simpan'
  const [sekarang, setSekarang] = useState(() => new Date())

  useEffect(() => {
    const interval = setInterval(() => setSekarang(new Date()), 1000)
    return () => clearInterval(interval)
  }, [])

  const jam = sekarang.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', timeZone: 'Asia/Jakarta' })

  // Absen offline yang belum kekirim ikut dihitung: server belum tau, tapi orangnya udah absen
  const jenisNgantre = useAntrean(profil.id).filter((a) => !a.gagal).at(-1)?.jenis

  // Ada 3 kemungkinan kondisi hari ini
  const udahMasuk = Boolean(absenHariIni) || Boolean(jenisNgantre)
  const udahPulang = Boolean(absenHariIni?.jam_pulang) || jenisNgantre === 'pulang'
  const jenis = udahMasuk ? 'pulang' : 'masuk'

  async function kirimAbsen() {
    setPesanError('')
    setLoading('lokasi')
    const waktu = new Date().toISOString() // cuma kepakai kalau ternyata offline
    const lokasi = await ambilLokasi() // minta izin GPS, maksimal nunggu 10 detik
    setLoading('simpan')
    const supabase = createClient()

    // rpc = panggil function di database. Namanya tergantung kondisi.
    // Sinyal jelek bisa gantung lama, jadi nunggunya dibatesin 15 detik.
    const { data, error, status: kode } = await supabase
      .rpc(jenis === 'masuk' ? 'absen_masuk' : 'absen_pulang', { p_lat: lokasi.lat, p_lng: lokasi.lng })
      .abortSignal(AbortSignal.timeout(15000))

    setLoading('')
    // Kode 0 = nggak pernah nyampe server -> simpan di HP, dikirim nanti (lihat KirimAntrean).
    // Kalau ternyata sempet nyampe, database nggak bakal nyatet dua kali.
    if (error && kode === 0) {
      try {
        tambahAntrean({ userId: profil.id, jenis, waktu, lat: lokasi.lat, lng: lokasi.lng })
      } catch {
        setPesanError('Nggak ada internet, dan HP ini nggak ngizinin nyimpen data.')
      }
      return
    }
    if (error) {
      setPesanError(error.message) // pesan dari database, contoh "Kamu udah absen masuk hari ini"
      return
    }
    // Jenis absennya ikut disimpen SEKARANG. Kenapa? Abis router.refresh() di bawah,
    // props absenHariIni keisi data baru, jadi variabel `jenis` di atas berubah
    // jadi 'pulang'. Kalau layar sukses baca `jenis`, tulisannya ikut salah.
    setHasil({ jenis, baris: data, lokasi })
    router.refresh() // minta server ambil ulang data, biar Beranda ikut update
  }

  // Tampilan setelah sukses
  if (hasil) {
    const { baris } = hasil
    const masuk = hasil.jenis === 'masuk'
    const jarak = masuk ? baris.jarak_masuk_meter : baris.jarak_pulang_meter
    const kejauhan = jarak > profil.kantor?.radius_meter
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center text-center">
        <div className="grid h-24 w-24 place-items-center rounded-full bg-accent text-on-accent">
          <CheckCircle2 size={52} />
        </div>
        <h1 className="mt-6 text-3xl font-extrabold">Absen {hasil.jenis} tercatat!</h1>
        <p className="mt-2 text-muted">
          Jam <b className="text-fg">{formatJam(masuk ? baris.jam_masuk : baris.jam_pulang)}</b>
          {profil.kantor ? ` di ${profil.kantor.nama}` : ''}.
        </p>
        <div className="mt-4">
          {masuk ? (
            baris.status === 'telat'
              ? <p className="text-sm font-semibold text-amber-500">Telat {baris.menit_telat} menit</p>
              : <p className="text-sm font-semibold text-muted">Tepat waktu 👍</p>
          ) : (
            <p className="text-sm text-muted">
              Kerja {formatDurasi(hitungMenitKerja(baris))}
              {baris.menit_lembur > 0 && ` · lembur ${baris.menit_lembur} menit (nunggu disetujui admin)`}
            </p>
          )}
        </div>
        <p className={`mt-2 flex items-center gap-1 text-sm ${kejauhan ? 'font-semibold text-amber-500' : 'text-muted'}`}>
          <MapPin size={14} className="shrink-0" />
          {jarak === null
            ? `${hasil.lokasi.alasan ?? 'Lokasi outlet belum diatur.'} Absen tetap kecatat.`
            : kejauhan
              ? `${jarak} m dari outlet, di luar radius. Absen kecatat & ditandai.`
              : `${jarak} m dari outlet`}
        </p>
        <Button className="mt-10" onClick={() => router.push('/home')}>Balik ke Beranda</Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-2xl font-extrabold">{udahPulang ? 'Absen hari ini' : `Absen ${jenis === 'masuk' ? 'Masuk' : 'Pulang'}`}</h1>
        <p className="text-muted">
          {shift
            ? `${shift.nama} · ${formatJamShift(shift.jam_masuk)}–${formatJamShift(shift.jam_pulang)} · toleransi ${shift.toleransi_menit} mnt`
            : 'Kamu belum punya shift, hubungi PIC outlet'}
        </p>
        {!hariKerja && shift && <p className="mt-1 text-sm font-semibold text-accent-fg">{libur ? `Hari ini libur: ${libur}` : 'Hari ini bukan hari kerja kamu'}</p>}
      </header>

      {/* Jam besar */}
      <div className="relative grid aspect-square place-items-center overflow-hidden rounded-3xl bg-ink text-white">
        <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-accent/40 blur-2xl" />
        <div className="text-center">
          <Clock size={36} className="mx-auto text-accent-soft" />
          <p className="mt-3 text-5xl font-extrabold tracking-tight" suppressHydrationWarning>{jam}</p>
          <p className="mt-1 text-sm text-white/50">WIB · jam server yang dipakai</p>
        </div>
      </div>

      {/* Status hari ini */}
      <Card className="grid grid-cols-2 gap-3 !p-4">
        <div>
          <p className="flex items-center gap-2 text-sm text-muted"><LogIn size={16} /> Masuk</p>
          <p className="mt-1 text-xl font-extrabold">{formatJam(absenHariIni?.jam_masuk)}</p>
        </div>
        <div>
          <p className="flex items-center gap-2 text-sm text-muted"><LogOut size={16} /> Pulang</p>
          <p className="mt-1 text-xl font-extrabold">{formatJam(absenHariIni?.jam_pulang)}</p>
        </div>
        {absenHariIni && (
          <div className="col-span-2 flex items-center gap-2 border-t border-line pt-3 text-sm">
            <StatusBadge status={absenHariIni.status} />
            {absenHariIni.menit_telat > 0 && <span className="text-muted">telat {absenHariIni.menit_telat} menit</span>}
          </div>
        )}
      </Card>

      {pesanError && <p className="text-sm font-semibold text-red-500">{pesanError}</p>}

      {udahPulang ? (
        <Button variant="outline" onClick={() => router.push('/riwayat')}>Udah beres hari ini · Lihat riwayat</Button>
      ) : (
        <Button onClick={kirimAbsen} disabled={Boolean(loading) || !shift}>
          {jenis === 'masuk' ? <LogIn size={20} /> : <LogOut size={20} />}
          {loading === 'lokasi' ? 'Ngecek lokasi...' : loading === 'simpan' ? 'Nyimpen...' : `Absen ${jenis === 'masuk' ? 'Masuk' : 'Pulang'} Sekarang`}
        </Button>
      )}
      {!udahPulang && (
        <p className="flex items-center justify-center gap-1 text-center text-xs text-muted">
          <MapPin size={14} className="shrink-0" /> Lokasi dicek sekali pas tombol ditekan, nggak dilacak terus.
        </p>
      )}
    </div>
  )
}
