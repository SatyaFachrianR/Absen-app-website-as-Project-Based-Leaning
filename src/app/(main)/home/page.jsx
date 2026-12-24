import HomeView from './HomeView.jsx'
import { ambilAbsensiBulanIni, ambilPengajuan, ambilProfil } from '../../../lib/data.js'

// page.jsx = Server Component (tanpa 'use client').
// Tugasnya cuma 1: ambil data dari database, terus kasih ke HomeView.
export default async function HomePage() {
  // Promise.all = jalanin 3 permintaan BARENGAN, bukan antre satu-satu.
  // Hasilnya array, langsung dibongkar jadi 3 variabel.
  const [profil, absensi, pengajuan] = await Promise.all([
    ambilProfil(),
    ambilAbsensiBulanIni(),
    ambilPengajuan(),
  ])

  return <HomeView profil={profil} absensi={absensi} pengajuan={pengajuan} />
}
