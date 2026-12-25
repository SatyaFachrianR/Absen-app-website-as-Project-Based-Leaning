import HomeView from './HomeView.jsx'
import { ambilKalender, ambilProfil, ambilStatusAbsen } from '../../../lib/data.js'
import { bulanIni } from '../../../lib/waktu.js'

// page.jsx = Server Component (tanpa 'use client').
// Tugasnya cuma 1: ambil data dari database, terus kasih ke HomeView.
export default async function HomePage() {
  // Promise.all = jalanin 3 permintaan BARENGAN, bukan antre satu-satu.
  // Hasilnya array, langsung dibongkar jadi 3 variabel.
  const [profil, status, harian] = await Promise.all([
    ambilProfil(),
    ambilStatusAbsen(),
    ambilKalender(bulanIni()),
  ])

  return <HomeView profil={profil} status={status} harian={harian} />
}
