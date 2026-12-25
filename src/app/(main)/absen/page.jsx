import AbsenView from './AbsenView.jsx'
import { ambilAbsensiBulanIni, ambilProfil } from '../../../lib/data.js'
import { tanggalHariIni } from '../../../lib/waktu.js'
import { cariAbsenAktif } from '../../../lib/rekap.js'

// Server: ambil profil (buat info shift) + absen yang lagi aktif
// (hari ini, atau kemarin kalau shift malam belum absen pulang)
export default async function AbsenPage() {
  const [profil, absensi] = await Promise.all([ambilProfil(), ambilAbsensiBulanIni()])
  const absenHariIni = cariAbsenAktif(absensi, profil.shift, tanggalHariIni())

  return <AbsenView profil={profil} absenHariIni={absenHariIni} />
}
