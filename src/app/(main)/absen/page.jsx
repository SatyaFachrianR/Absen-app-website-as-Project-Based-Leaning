'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Camera, CheckCircle2, MapPin, RotateCcw, ScanFace } from 'lucide-react'
import Button from '../../../components/Button.jsx'
import Card from '../../../components/Card.jsx'
import { outlet, shiftHariIni } from '../../../data/dummy.js'

// Halaman Absen (DUMMY). Kamera & GPS beneran nanti di cabang 2.
// Alurnya kita bikin pakai "tahap": 'kamera' -> 'preview' -> 'sukses'
export default function Absen() {
  const router = useRouter()
  const [tahap, setTahap] = useState('kamera')
  const jarakDummy = 24 // pura-puranya karyawan 24 meter dari outlet
  const dalamRadius = jarakDummy <= outlet.radiusMeter // true / false

  const jam = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })

  // Tampilan kalau absen sukses
  if (tahap === 'sukses') {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center text-center">
        <div className="grid h-24 w-24 place-items-center rounded-full bg-lime text-ink">
          <CheckCircle2 size={52} />
        </div>
        <h1 className="mt-6 text-3xl font-extrabold">Absen berhasil!</h1>
        <p className="mt-2 text-muted">Tercatat masuk jam <b className="text-fg">{jam}</b> di {outlet.nama}.</p>
        <Button className="mt-10" onClick={() => router.push('/home')}>Balik ke Beranda</Button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-2xl font-extrabold">Absen Masuk</h1>
        <p className="text-muted">{shiftHariIni.nama} · {shiftHariIni.jamMasuk}–{shiftHariIni.jamPulang}</p>
      </header>

      {/* Bingkai kamera (pura-pura) */}
      <div className="relative aspect-[3/4] overflow-hidden rounded-3xl bg-ink">
        {tahap === 'kamera' ? (
          <div className="absolute inset-0 grid place-items-center text-white/30">
            <ScanFace size={120} strokeWidth={1} />
          </div>
        ) : (
          // tahap 'preview': anggap foto udah diambil
          <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-neutral-700 to-neutral-900 text-white/70">
            <div className="text-center">
              <ScanFace size={80} strokeWidth={1.2} className="mx-auto" />
              <p className="mt-2 text-sm">Foto selfie (dummy)</p>
            </div>
          </div>
        )}
        {/* Sudut-sudut bingkai lime */}
        <div className="absolute inset-8 rounded-[2rem] border-2 border-dashed border-lime/60" />
        <span className="absolute left-4 top-4 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white">
          {jam} WIB
        </span>
      </div>

      {/* Info lokasi */}
      <Card className="flex items-center gap-4 !p-4">
        <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${dalamRadius ? 'bg-lime text-ink' : 'bg-red-500 text-white'}`}>
          <MapPin size={22} />
        </div>
        <div className="min-w-0">
          <p className="font-semibold">{dalamRadius ? 'Kamu di area outlet' : 'Kamu di luar area outlet'}</p>
          <p className="truncate text-sm text-muted">{jarakDummy} m dari {outlet.nama} · maks {outlet.radiusMeter} m</p>
        </div>
      </Card>

      {/* Tombol berubah tergantung tahap */}
      {tahap === 'kamera' ? (
        <Button onClick={() => setTahap('preview')} disabled={!dalamRadius}>
          <Camera size={20} /> Ambil Foto
        </Button>
      ) : (
        <div className="grid grid-cols-[auto_1fr] gap-3">
          <Button variant="outline" className="!w-auto" onClick={() => setTahap('kamera')} aria-label="Foto ulang">
            <RotateCcw size={20} />
          </Button>
          <Button onClick={() => setTahap('sukses')}>Kirim Absen</Button>
        </div>
      )}
    </div>
  )
}
