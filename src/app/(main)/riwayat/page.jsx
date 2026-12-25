import RiwayatView from './RiwayatView.jsx'
import { ambilKalender } from '../../../lib/data.js'
import { cekBulan } from '../../../lib/waktu.js'

// searchParams = isi setelah "?" di alamat.
// Contoh /riwayat?bulan=2026-11&filter=lembur -> { bulan: '2026-11', filter: 'lembur' }
export default async function RiwayatPage({ searchParams }) {
  const { filter, bulan: teksBulan } = await searchParams
  const bulan = cekBulan(teksBulan)
  const harian = await ambilKalender(bulan)

  return <RiwayatView harian={harian} bulan={bulan} filterAwal={filter} />
}
