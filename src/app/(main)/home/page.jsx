'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Clock, FileText, LogIn, LogOut, MapPin, Palmtree, Timer, Wallet } from 'lucide-react'
import Card from '../../../components/Card.jsx'
import StatusBadge from '../../../components/StatusBadge.jsx'
import ThemeToggle from '../../../components/ThemeToggle.jsx'
import { menuCepat, riwayat, ringkasanBulanIni, shiftHariIni, user } from '../../../data/dummy.js'

// "Kamus" nama icon (teks) -> komponen icon aslinya
const daftarIcon = { FileText, Palmtree, Timer, Wallet }

export default function Home() {
  // Jam yang jalan terus: simpan waktu sekarang di state
  const [sekarang, setSekarang] = useState(new Date())

  useEffect(() => {
    // setInterval = "jalankan function ini TIAP 1 detik"
    const interval = setInterval(() => setSekarang(new Date()), 1000)
    return () => clearInterval(interval) // stop kalau halaman ditinggal
  }, []) // [] kosong = cuma dipasang sekali pas halaman muncul

  const jam = sekarang.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
  const tanggal = sekarang.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })
  const absenHariIni = riwayat[0] // data paling atas = hari ini

  return (
    <div className="flex flex-col gap-5">
      {/* Header: sapaan + tombol mode */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-full bg-lime text-lg font-extrabold text-ink">
            {user.nama.charAt(0)}
          </div>
          <div>
            <p className="text-sm text-muted">Halo,</p>
            <p className="font-bold">{user.nama}</p>
          </div>
        </div>
        <ThemeToggle />
      </header>

      {/* Kartu utama: jam + shift + tombol absen. Selalu hitam di dua mode biar jadi "pusat perhatian" */}
      <div className="relative overflow-hidden rounded-3xl bg-ink p-6 text-white">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-lime/20 blur-2xl" />
        <p className="text-sm capitalize text-white/60">{tanggal}</p>
        <p className="mt-1 text-6xl font-extrabold tracking-tight">{jam}</p>

        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          <span className="flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5">
            <Clock size={14} /> {shiftHariIni.nama} · {shiftHariIni.jamMasuk}–{shiftHariIni.jamPulang}
          </span>
          <span className="flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5">
            <MapPin size={14} /> {user.outlet}
          </span>
        </div>

        <Link
          href="/absen"
          className="mt-6 flex items-center justify-between rounded-2xl bg-lime px-5 py-4 font-bold text-ink transition active:scale-[0.98]"
        >
          {absenHariIni.masuk ? 'Absen Pulang' : 'Absen Masuk'}
          <ArrowUpRight size={22} />
        </Link>
      </div>

      {/* Status absen hari ini */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="!p-4">
          <div className="flex items-center gap-2 text-sm text-muted"><LogIn size={16} /> Masuk</div>
          <p className="mt-1 text-2xl font-extrabold">{absenHariIni.masuk ?? '--:--'}</p>
        </Card>
        <Card className="!p-4">
          <div className="flex items-center gap-2 text-sm text-muted"><LogOut size={16} /> Pulang</div>
          <p className="mt-1 text-2xl font-extrabold">{absenHariIni.pulang ?? '--:--'}</p>
        </Card>
      </div>

      {/* Ringkasan bulan ini */}
      <Card>
        <p className="font-bold">Bulan ini</p>
        <div className="mt-4 grid grid-cols-4 text-center">
          {/* Object.entries ngubah object jadi daftar [kunci, nilai], biar bisa di-.map() */}
          {Object.entries(ringkasanBulanIni).map(([label, angka]) => (
            <div key={label}>
              <p className={`text-2xl font-extrabold ${label === 'hadir' ? 'text-fg' : 'text-muted'}`}>{angka}</p>
              <p className="text-xs capitalize text-muted">{label}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Menu cepat */}
      <div className="grid grid-cols-4 gap-3">
        {menuCepat.map((item) => {
          const Icon = daftarIcon[item.icon]
          return (
            <button key={item.label} className="flex flex-col items-center gap-2">
              <span className="grid h-14 w-14 place-items-center rounded-2xl border border-line bg-surface transition hover:border-lime">
                <Icon size={22} />
              </span>
              <span className="text-xs font-medium">{item.label}</span>
            </button>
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
          {/* .slice(1, 4) = ambil data ke-2 sampai ke-4 (yang hari ini udah ditampilin di atas) */}
          {riwayat.slice(1, 4).map((r) => (
            <Card key={r.id} className="flex items-center justify-between !p-4">
              <div>
                <p className="font-semibold">{r.tanggal}</p>
                <p className="text-sm text-muted">{r.masuk ?? '--:--'} – {r.pulang ?? '--:--'}</p>
              </div>
              <StatusBadge status={r.status} />
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}
