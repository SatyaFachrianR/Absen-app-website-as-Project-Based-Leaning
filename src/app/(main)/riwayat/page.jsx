import RiwayatView from './RiwayatView.jsx'
import { ambilAbsensiBulanIni, ambilPengajuan, ambilProfil } from '../../../lib/data.js'
import { namaBulanIni } from '../../../lib/waktu.js'

// Server: ambil absensi + pengajuan + profil (buat hari kerja & tanggal bergabung).
// searchParams.filter dipakai buat buka langsung filter tertentu, contoh /riwayat?filter=lembur
export default async function RiwayatPage({ searchParams }) {
  const { filter } = await searchParams
  const [profil, absensi, pengajuan] = await Promise.all([
    ambilProfil(),
    ambilAbsensiBulanIni(),
    ambilPengajuan(),
  ])

  return (
    <RiwayatView
      profil={profil}
      absensi={absensi}
      pengajuan={pengajuan}
      bulan={namaBulanIni()}
      filterAwal={filter}
    />
  )
}
