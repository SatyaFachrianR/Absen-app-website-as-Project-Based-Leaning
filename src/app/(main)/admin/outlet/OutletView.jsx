'use client'

import { useState } from 'react'
import { MapPin } from 'lucide-react'
import Button from '../../../../components/Button.jsx'
import Card from '../../../../components/Card.jsx'
import Isian from '../../../../components/Isian.jsx'
import Pesan from '../../../../components/Pesan.jsx'
import { useSimpan } from '../../../../hooks/useSimpan.js'
import { ambilLokasi } from '../../../../lib/lokasi.js'
import { createClient } from '../../../../lib/supabase/client.js'

// Titik pusat & radius outlet, patokan buat nandain absen yang kejauhan
export default function OutletView({ kantor }) {
  const { loading, pesan, simpan } = useSimpan()
  const [titik, setTitik] = useState({ lat: kantor.latitude ?? '', lng: kantor.longitude ?? '' })
  const [infoLokasi, setInfoLokasi] = useState('')

  async function pakaiLokasiSekarang() {
    setInfoLokasi('Ngecek lokasi...')
    const l = await ambilLokasi()
    if (l.lat === null) return setInfoLokasi(l.alasan)
    setTitik({ lat: l.lat, lng: l.lng })
    setInfoLokasi(`Kebaca, akurasi ±${l.akurasi} m. Jangan lupa disimpan.`)
  }

  function handleSubmit(e) {
    e.preventDefault()
    const isian = Object.fromEntries(new FormData(e.currentTarget))
    simpan(() => createClient().from('kantor').update({
      nama: isian.nama.trim(),
      latitude: Number(titik.lat),
      longitude: Number(titik.lng),
      radius_meter: Number(isian.radius),
    }).eq('id', kantor.id).select('id'), 'Outlet tersimpan.')
  }

  return (
    <Card>
      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <Isian label="Nama outlet" name="nama" defaultValue={kantor.nama} required />
        <div className="grid grid-cols-2 gap-3">
          <Isian label="Latitude" type="number" step="any" min={-90} max={90} value={titik.lat} onChange={(e) => setTitik({ ...titik, lat: e.target.value })} required />
          <Isian label="Longitude" type="number" step="any" min={-180} max={180} value={titik.lng} onChange={(e) => setTitik({ ...titik, lng: e.target.value })} required />
        </div>
        <button type="button" onClick={pakaiLokasiSekarang} className="flex items-center gap-2 self-start text-sm font-semibold text-accent-fg">
          <MapPin size={16} /> Pakai lokasi gua sekarang
        </button>
        {infoLokasi && <p className="text-xs text-muted">{infoLokasi}</p>}
        <Isian label="Radius (meter)" name="radius" type="number" min={10} max={5000} defaultValue={kantor.radius_meter} required />
        <p className="text-xs text-muted">Absen di luar radius tetap diterima, cuma ditandai di sini & di riwayat karyawan.</p>
        <Pesan pesan={pesan} />
        <Button type="submit" disabled={loading}>Simpan outlet</Button>
      </form>
    </Card>
  )
}
