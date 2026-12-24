import RiwayatView from './RiwayatView.jsx'
import { ambilAbsensiBulanIni } from '../../../lib/data.js'
import { namaBulanIni } from '../../../lib/waktu.js'

// Server: ambil absensi bulan ini, filter-nya diurus RiwayatView (browser)
export default async function RiwayatPage() {
  const absensi = await ambilAbsensiBulanIni()
  return <RiwayatView absensi={absensi} bulan={namaBulanIni()} />
}
