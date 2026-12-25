import AdminView from './AdminView.jsx'
import { ambilKehadiranHariIni, ambilLemburMenunggu, ambilSemuaPengajuan, wajibAdmin } from '../../../lib/data.js'

// Tab "Hari ini": kehadiran + yang nunggu keputusan (pengajuan & lembur).
// Pengaman 1: wajibAdmin() -> bukan admin dilempar ke /home.
// Pengaman 2 (yang beneran): RLS di database. Biarpun ada yang maksa buka,
// data karyawan lain nggak bakal kekirim kalau dia bukan admin.
export default async function AdminPage() {
  await wajibAdmin()
  const [kehadiran, pengajuan, lembur] = await Promise.all([
    ambilKehadiranHariIni(),
    ambilSemuaPengajuan(),
    ambilLemburMenunggu(),
  ])
  return <AdminView kehadiran={kehadiran} pengajuan={pengajuan} lembur={lembur} />
}
