'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react'
import Button from '../../../../components/Button.jsx'
import Card from '../../../../components/Card.jsx'
import Pesan from '../../../../components/Pesan.jsx'
import { useSimpan } from '../../../../hooks/useSimpan.js'
import { createClient } from '../../../../lib/supabase/client.js'
import { formatTanggal } from '../../../../lib/waktu.js'
import { geserTanggal, shiftBerikutnya, susunRotasi } from '../../../../lib/rekap.js'

const MINGGU_KE_DEPAN = 4

export default function JadwalView({ minggu, karyawan, shift, jadwal }) {
  const { loading, pesan, simpan } = useSimpan()
  const daftarShiftId = shift.map((s) => s.id)

  // Shift seseorang di minggu tertentu: dari jadwal, kalau kosong pakai shift dasar
  const shiftDi = (k, mingguMulai) =>
    jadwal.find((j) => j.karyawan_id === k.id && j.minggu_mulai === mingguMulai)?.shift_id ?? k.shift_id ?? daftarShiftId[0]

  // { idKaryawan: idShift } buat minggu yang lagi dibuka
  const [pilihan, setPilihan] = useState(() => Object.fromEntries(karyawan.map((k) => [k.id, shiftDi(k, minggu)])))

  // upsert = update kalau udah ada, insert kalau belum.
  // onConflict: "udah ada" itu artinya karyawan & minggunya sama.
  const simpanBaris = (baris, sukses) =>
    simpan(() => createClient().from('jadwal_shift').upsert(baris, { onConflict: 'karyawan_id,minggu_mulai' }).select('id'), sukses)

  const barisMingguIni = Object.entries(pilihan).map(([id, shiftId]) => ({ karyawan_id: id, minggu_mulai: minggu, shift_id: shiftId }))

  // Isi pilihan dari giliran minggu lalu, belum disimpen
  function putarDariMingguLalu() {
    const lalu = geserTanggal(minggu, -7)
    setPilihan(Object.fromEntries(karyawan.map((k) => [k.id, shiftBerikutnya(shiftDi(k, lalu), daftarShiftId)])))
  }

  function rotasiKeDepan() {
    if (!window.confirm(`Jadwal ${MINGGU_KE_DEPAN} minggu setelah ini bakal ditimpa. Lanjut?`)) return
    const baris = susunRotasi({ jadwal: pilihan, daftarShiftId, mulai: minggu, jumlahMinggu: MINGGU_KE_DEPAN })
    simpanBaris([...barisMingguIni, ...baris], `Rotasi ${MINGGU_KE_DEPAN} minggu ke depan tersimpan.`)
  }

  const gaya = 'grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-surface'
  return (
    <>
      <div className="flex items-center justify-between gap-2 text-center">
        <Link href={`/admin/jadwal?minggu=${geserTanggal(minggu, -7)}`} aria-label="Minggu sebelumnya" className={gaya}><ChevronLeft size={18} /></Link>
        <p className="text-sm font-bold">{formatTanggal(minggu)} – {formatTanggal(geserTanggal(minggu, 6))}</p>
        <Link href={`/admin/jadwal?minggu=${geserTanggal(minggu, 7)}`} aria-label="Minggu berikutnya" className={gaya}><ChevronRight size={18} /></Link>
      </div>

      <Card className="flex flex-col divide-y divide-line !p-0">
        {karyawan.map((k) => (
          <label key={k.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="min-w-0 truncate font-semibold">{k.nama}</span>
            <select
              value={pilihan[k.id]}
              onChange={(e) => setPilihan({ ...pilihan, [k.id]: Number(e.target.value) })}
              className="rounded-xl border border-line bg-surface px-3 py-2 text-sm text-fg"
            >
              {shift.map((s) => <option key={s.id} value={s.id}>{s.nama}</option>)}
            </select>
          </label>
        ))}
      </Card>

      <button onClick={putarDariMingguLalu} className="flex items-center gap-2 self-start text-sm font-semibold text-accent-fg">
        <RefreshCw size={16} /> Isi dari giliran minggu lalu
      </button>
      <Pesan pesan={pesan} />
      <Button disabled={loading} onClick={() => simpanBaris(barisMingguIni, 'Jadwal minggu ini tersimpan.')}>Simpan minggu ini</Button>
      <Button variant="outline" disabled={loading} onClick={rotasiKeDepan}>Simpan + rotasi {MINGGU_KE_DEPAN} minggu ke depan</Button>
    </>
  )
}
