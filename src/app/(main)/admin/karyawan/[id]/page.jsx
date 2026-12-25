import { notFound } from 'next/navigation'
import DetailView from './DetailView.jsx'
import { ambilKalender, ambilKaryawan, ambilSemuaShift, wajibAdmin } from '../../../../../lib/data.js'
import { cekBulan } from '../../../../../lib/waktu.js'

// Folder "[id]" = bagian alamat yang berubah-ubah.
// /admin/karyawan/abc -> params.id = 'abc'
export default async function DetailKaryawanPage({ params, searchParams }) {
  await wajibAdmin()
  const { id } = await params
  const { bulan: teksBulan } = await searchParams
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound() // bukan bentuk UUID, nggak usah nanya database

  const bulan = cekBulan(teksBulan)
  const [karyawan, shift, harian] = await Promise.all([ambilKaryawan(id), ambilSemuaShift(), ambilKalender(bulan, id)])
  if (!karyawan) notFound()

  // key: ganti karyawan -> komponennya dibikin ulang, isian form lama nggak kebawa
  return <DetailView key={id} karyawan={karyawan} shift={shift} harian={harian} bulan={bulan} />
}
