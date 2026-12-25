'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, CheckCircle2, Clock, FileText, Hourglass, LogIn, LogOut, MapPin, Palmtree, Timer, Wallet } from 'lucide-react'
import Card from '../../../components/Card.jsx'
import StatusBadge from '../../../components/StatusBadge.jsx'
import ThemeToggle from '../../../components/ThemeToggle.jsx'
import { formatDurasi, formatJam, formatJamShift, formatTanggal, tanggalHariIni } from '../../../lib/waktu.js'
import { cariAbsenAktif, rekapBulan } from '../../../lib/rekap.js'
import { harianBulanIni } from '../../../lib/harian.js'

// Menu cepat. "href" kosong (null) = fiturnya belum ada.
const menuCepat = [
  { label: 'Izin', Icon: FileText, href: '/pengajuan?jenis=izin' },
  { label: 'Cuti', Icon: Palmtree, href: '/pengajuan?jenis=cuti' },
  { label: 'Lembur', Icon: Timer, href: '/riwayat?filter=lembur' },
  { label: 'Slip Gaji', Icon: Wallet, href: null },
]

// Props datang dari page.jsx (server): profil, absensi bulan ini, pengajuan
export default function HomeView({ profil, absensi, pengajuan }) {
  // Jam yang jalan terus: simpan waktu sekarang di state
  const [sekarang, setSekarang] = useState(() => new Date())

  useEffect(() => {
    // setInterval = "jalankan function ini TIAP 1 detik"
    const interval = setInterval(() => setSekarang(new Date()), 1000)
    return () => clearInterval(interval) // stop kalau halaman ditinggal
  }, []) // [] kosong = cuma dipasang sekali pas halaman muncul

  const jam = sekarang.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })
  const tanggal = sekarang.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Jakarta' })

  // Absen yang lagi aktif: hari ini, atau kemarin kalau shift malam belum pulang
  const hariIni = tanggalHariIni()
  const absenHariIni = cariAbsenAktif(absensi, profil.shift, hariIni)

  // Tentuin tulisan tombol dari kondisi absen hari ini
  let labelTombol = 'Absen Masuk'
  if (absenHariIni?.jam_pulang) labelTombol = 'Udah beres hari ini'
  else if (absenHariIni) labelTombol = 'Absen Pulang'

  // Daftar harian bulan ini (hadir/telat/izin/alpha), terus direkap
  const harian = harianBulanIni({ profil, absensi, pengajuan })
  const rekap = rekapBulan(harian)
  const ringkasan = { hadir: rekap.hadir, telat: rekap.telat, izin: rekap.izin, alpha: rekap.alpha }

  // Riwayat singkat: 3 hari terakhir selain hari ini
  const riwayatSingkat = harian.filter((h) => h.tanggal !== hariIni).slice(0, 3)

  return (
    <div className="flex flex-col gap-5">
      {/* Header: sapaan + tombol mode */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-accent text-lg font-extrabold text-on-accent">
            {profil.nama.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="text-sm text-muted">Halo,</p>
            <p className="font-bold">{profil.nama}</p>
          </div>
        </div>
        <ThemeToggle />
      </header>

      {/* Kartu utama: jam + shift + tombol absen */}
      <div className="relative overflow-hidden rounded-3xl bg-ink p-6 text-white">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-accent/40 blur-2xl" />
        {/* suppressHydrationWarning: jam di server & browser beda beberapa detik, itu wajar */}
        <p className="text-sm capitalize text-white/60" suppressHydrationWarning>{tanggal}</p>
        <p className="mt-1 text-6xl font-extrabold tracking-tight" suppressHydrationWarning>{jam}</p>

        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          <span className="flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5">
            <Clock size={14} />
            {profil.shift
              ? `${profil.shift.nama} · ${formatJamShift(profil.shift.jam_masuk)}–${formatJamShift(profil.shift.jam_pulang)}`
              : 'Belum ada shift'}
          </span>
          <span className="flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5">
            <MapPin size={14} /> {profil.kantor?.nama ?? 'Belum ada outlet'}
          </span>
        </div>

        <Link
          href="/absen"
          className="mt-6 flex items-center justify-between rounded-2xl bg-accent px-5 py-4 font-bold text-on-accent transition active:scale-[0.98]"
        >
          {labelTombol}
          {absenHariIni?.jam_pulang ? <CheckCircle2 size={22} /> : <ArrowUpRight size={22} />}
        </Link>
      </div>

      {/* Status absen hari ini */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="!p-4">
          <div className="flex items-center gap-2 text-sm text-muted"><LogIn size={16} /> Masuk</div>
          <p className="mt-1 text-2xl font-extrabold">{formatJam(absenHariIni?.jam_masuk)}</p>
        </Card>
        <Card className="!p-4">
          <div className="flex items-center gap-2 text-sm text-muted"><LogOut size={16} /> Pulang</div>
          <p className="mt-1 text-2xl font-extrabold">{formatJam(absenHariIni?.jam_pulang)}</p>
        </Card>
      </div>

      {/* Ringkasan bulan ini */}
      <Card>
        <p className="font-bold">Bulan ini</p>
        <div className="mt-4 grid grid-cols-4 text-center">
          {/* Object.entries ngubah object jadi daftar [kunci, nilai], biar bisa di-.map() */}
          {Object.entries(ringkasan).map(([label, angka]) => (
            <div key={label}>
              <p className={`text-2xl font-extrabold ${label === 'hadir' ? 'text-fg' : 'text-muted'}`}>{angka}</p>
              <p className="text-xs capitalize text-muted">{label}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center text-sm">
          <div>
            <p className="flex items-center justify-center gap-1 text-muted"><Hourglass size={14} /> Kerja</p>
            <p className="font-bold">{formatDurasi(rekap.menitKerja)}</p>
          </div>
          <div>
            <p className="text-muted">Telat</p>
            <p className="font-bold">{rekap.menitTelat} mnt</p>
          </div>
          <div>
            <p className="text-muted">Lembur</p>
            <p className="font-bold">{formatDurasi(rekap.menitLembur)}</p>
          </div>
        </div>
      </Card>

      {/* Menu cepat */}
      <div className="grid grid-cols-4 gap-3">
        {menuCepat.map(({ label, Icon, href }) => {
          const isi = (
            <>
              <span className="grid h-14 w-14 place-items-center rounded-2xl border border-line bg-surface transition hover:border-accent-fg">
                <Icon size={22} />
              </span>
              <span className="text-xs font-medium">{label}</span>
            </>
          )
          // Ada href -> jadi link. Nggak ada -> tombol mati + tulisan "segera"
          return href ? (
            <Link key={label} href={href} className="flex flex-col items-center gap-2">{isi}</Link>
          ) : (
            <div key={label} className="flex flex-col items-center gap-2 opacity-40" title="Segera hadir">{isi}</div>
          )
        })}
      </div>

      {/* Riwayat singkat */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <p className="font-bold">Absen terakhir</p>
          <Link href="/riwayat" className="text-sm font-semibold text-muted hover:text-fg">Lihat semua</Link>
        </div>
        <div className="flex flex-col gap-2">
          {riwayatSingkat.map((r) => (
            <Card key={r.tanggal} className="flex items-center justify-between !p-4">
              <div>
                <p className="font-semibold">{formatTanggal(r.tanggal)}</p>
                <p className="text-sm capitalize text-muted">
                  {r.absen ? `${formatJam(r.absen.jam_masuk)} – ${formatJam(r.absen.jam_pulang)}` : r.jenis ?? 'Nggak absen'}
                </p>
              </div>
              <StatusBadge status={r.status} />
            </Card>
          ))}
          {riwayatSingkat.length === 0 && (
            <p className="py-6 text-center text-sm text-muted">Belum ada catatan sebelumnya bulan ini.</p>
          )}
        </div>
      </div>
    </div>
  )
}
