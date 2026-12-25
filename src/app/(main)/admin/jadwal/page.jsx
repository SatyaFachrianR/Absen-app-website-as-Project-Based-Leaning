import JadwalView from './JadwalView.jsx'
import ShiftView from './ShiftView.jsx'
import { ambilJadwal, ambilSemuaKaryawan, ambilSemuaShift, wajibAdmin } from '../../../../lib/data.js'
import { tanggalHariIni } from '../../../../lib/waktu.js'
import { seninMinggu } from '../../../../lib/rekap.js'

// /admin/jadwal?minggu=2026-12-21. Tanggal apa pun digeser ke hari Senin minggu itu.
export default async function JadwalPage({ searchParams }) {
  await wajibAdmin()
  const { minggu: teks } = await searchParams
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(teks ?? '') && !Number.isNaN(Date.parse(teks))
  const minggu = seninMinggu(valid ? teks : tanggalHariIni())

  const [karyawan, shift, jadwal] = await Promise.all([ambilSemuaKaryawan(), ambilSemuaShift(), ambilJadwal(minggu)])
  return (
    <>
      <JadwalView key={minggu} minggu={minggu} karyawan={karyawan} shift={shift} jadwal={jadwal} />
      <ShiftView shift={shift} />
    </>
  )
}
