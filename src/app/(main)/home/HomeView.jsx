'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, CheckCircle2, Clock, FileText, Hourglass, LogIn, LogOut, MapPin, Palmtree, Timer, Wallet } from 'lucide-react'
import Card from '../../../components/Card.jsx'
import StatusBadge from '../../../components/StatusBadge.jsx'
import ThemeToggle from '../../../components/ThemeToggle.jsx'
import { awalBulanIni, formatDurasi, formatJam, formatJamShift, formatTanggal, tanggalHariIni } from '../../../lib/waktu.js'
import { rekapBulan } from '../../../lib/rekap.js'

// Menu cepat. "href" kosong (null) = fiturnya belum ada.
const menuCepat = [
  { label: 'Izin', Icon: FileText, href: '/pengajuan?jenis=izin' },
  { label: 'Cuti', Icon: Palmtree, href: '/pengajuan?jenis=cuti' },
  { label: 'Lembur', Icon: Timer, href: null },
  { label: 'Slip Gaji', Icon: Wallet, href: null },
]

// Props datang dari page.jsx (server): profil, absensi bulan ini, pengajuan
export default function HomeView({ profil, absensi, pengajuan }) {
  // Jam yang jalan terus: simpan waktu sekarang di state
  const [sekarang, setSekarang] = useState(new Date())

  useEffect(() => {
    // setInterval = "jalankan function ini TIAP 1 detik"
    const interval = setInterval(() => setSekarang(new Date()), 1000)
    return () => clearInterval(interval) // stop kalau halaman ditinggal
  }, []) // [] kosong = cuma dipasang sekali pas halaman muncul

  const jam = sekarang.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })
  const tanggal = sekarang.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Jakarta' })

  // .find() = cari 1 item pertama yang cocok. Nggak ketemu -> undefined
  const hariIni = tanggalHariIni()
  const absenHariIni = absensi.find((a) => a.tanggal === hariIni)

  // Tentuin tulisan tombol dari kondisi absen hari ini
  let labelTombol = 'Absen Masuk'
  if (absenHariIni?.jam_pulang) labelTombol = 'Udah beres hari ini'
  else if (absenHariIni) labelTombol = 'Absen Pulang'

  const rekap = rekapBulan(absensi, pengajuan, awalBulanIni(), hariIni)
  const ringkasan = { hadir: rekap.hadir, telat: rekap.telat, izin: rekap.izin, alpha: rekap.alpha }

  // Riwayat singkat: 3 absen terakhir selain hari ini
  const riwayatSingkat = absensi.filter((a) => a.tanggal !== hariIni).slice(0, 3)

  return (
    <div className="flex flex-col gap-5">
      {/* Header: sapaan + tombol mode */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-lime text-lg font-extrabold text-ink">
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
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-lime/20 blur-2xl" />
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
          className="mt-6 flex items-center justify-between rounded-2xl bg-lime px-5 py-4 font-bold text-ink transition active:scale-[0.98]"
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
              <span className="grid h-14 w-14 place-items-center rounded-2xl border border-line bg-surface transition hover:border-lime">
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
            <Card key={r.id} className="flex items-center justify-between !p-4">
              <div>
                <p className="font-semibold">{formatTanggal(r.tanggal)}</p>
                <p className="text-sm text-muted">{formatJam(r.jam_masuk)} – {formatJam(r.jam_pulang)}</p>
              </div>
              <StatusBadge status={r.status} />
            </Card>
          ))}
          {riwayatSingkat.length === 0 && (
            <p className="py-6 text-center text-sm text-muted">Belum ada absen sebelumnya bulan ini.</p>
          )}
        </div>
      </div>
    </div>
  )
}
