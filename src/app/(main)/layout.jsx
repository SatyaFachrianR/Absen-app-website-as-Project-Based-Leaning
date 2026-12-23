import BottomNav from '../../components/BottomNav.jsx'

// Layout = "bingkai" yang sama buat halaman-halaman utama.
// Folder "(main)" pakai kurung = route group: cuma buat ngelompokin,
// NGGAK masuk ke alamat. Jadi src/app/(main)/home -> alamatnya /home.
// {children} = tempat isi halaman (Home/Riwayat/Profil) ditaruh (dulu <Outlet />).
export default function MainLayout({ children }) {
  return (
    <div className="mx-auto min-h-screen max-w-md px-5 pb-36 pt-6">
      {children}
      <BottomNav />
    </div>
  )
}
