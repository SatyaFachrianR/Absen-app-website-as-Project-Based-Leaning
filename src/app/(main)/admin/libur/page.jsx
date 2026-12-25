import LiburView from './LiburView.jsx'
import { ambilLibur, wajibAdmin } from '../../../../lib/data.js'
import { tanggalHariIni } from '../../../../lib/waktu.js'

export default async function LiburPage({ searchParams }) {
  await wajibAdmin()
  const { tahun: teks } = await searchParams
  const tahun = Number(/^20\d{2}$/.test(teks ?? '') ? teks : tanggalHariIni().slice(0, 4))
  return <LiburView tahun={tahun} libur={await ambilLibur(tahun)} />
}
