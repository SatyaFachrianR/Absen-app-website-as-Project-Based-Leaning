import AbsenView from './AbsenView.jsx'
import { ambilAbsensiBulanIni, ambilProfil } from '../../../lib/data.js'
import { tanggalHariIni } from '../../../lib/waktu.js'

// Server: ambil profil (buat info shift) + absen hari ini
export default async function AbsenPage() {
  const [profil, absensi] = await Promise.all([ambilProfil(), ambilAbsensiBulanIni()])
  const absenHariIni = absensi.find((a) => a.tanggal === tanggalHariIni()) ?? null

  return <AbsenView profil={profil} absenHariIni={absenHariIni} />
}
