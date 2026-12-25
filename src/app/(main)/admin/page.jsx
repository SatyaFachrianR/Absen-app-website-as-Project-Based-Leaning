import { redirect } from 'next/navigation'
import AdminView from './AdminView.jsx'
import { ambilKehadiranHariIni, ambilProfil, ambilSemuaPengajuan } from '../../../lib/data.js'

// Halaman admin/PIC: kehadiran hari ini + approval pengajuan.
// Pengaman 1: bukan admin -> dilempar ke /home.
// Pengaman 2 (yang beneran): RLS di database. Biarpun ada yang maksa buka,
// data karyawan lain nggak bakal kekirim kalau dia bukan admin.
export default async function AdminPage() {
  const profil = await ambilProfil()
  if (profil.role !== 'admin') redirect('/home')

  const [kehadiran, pengajuan] = await Promise.all([ambilKehadiranHariIni(), ambilSemuaPengajuan()])

  return <AdminView kehadiran={kehadiran} pengajuan={pengajuan} />
}
