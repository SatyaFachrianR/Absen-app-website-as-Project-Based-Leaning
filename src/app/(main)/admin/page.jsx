import AdminView from './AdminView.jsx'
import { ambilKehadiranHariIni, ambilLemburMenunggu, ambilOfflineMenunggu, ambilSemuaPengajuan, wajibAdmin } from '../../../lib/data.js'

// Tab "Hari ini": kehadiran + yang nunggu keputusan (pengajuan, lembur, absen offline).
// Pengaman 1: wajibAdmin() -> bukan admin dilempar ke /home.
// Pengaman 2 (yang beneran): RLS di database. Biarpun ada yang maksa buka,
// data karyawan lain nggak bakal kekirim kalau dia bukan admin.
export default async function AdminPage() {
  await wajibAdmin()
  const [kehadiran, pengajuan, lembur, offline] = await Promise.all([
    ambilKehadiranHariIni(),
    ambilSemuaPengajuan(),
    ambilLemburMenunggu(),
    ambilOfflineMenunggu(),
  ])
  return <AdminView kehadiran={kehadiran} pengajuan={pengajuan} lembur={lembur} offline={offline} />
}
