import { Outlet } from 'react-router-dom'
import BottomNav from './BottomNav.jsx'

// Layout = "bingkai" yang sama buat halaman-halaman utama.
// <Outlet /> = tempat isi halaman (Home/Riwayat/Profil) ditaruh.
export default function Layout() {
  return (
    <div className="mx-auto min-h-screen max-w-md px-5 pb-36 pt-6">
      <Outlet />
      <BottomNav />
    </div>
  )
}
