import BottomNav from '../../components/BottomNav.jsx'
import { ambilJumlahMenunggu, ambilProfil } from '../../lib/data.js'

// Layout = "bingkai" yang sama buat halaman-halaman utama.
// Folder "(main)" pakai kurung = route group: cuma buat ngelompokin,
// NGGAK masuk ke alamat. Jadi src/app/(main)/home -> alamatnya /home.
// {children} = tempat isi halaman (Home/Riwayat/Profil) ditaruh.
export default async function MainLayout({ children }) {
  // Cek role buat nentuin menu Admin muncul atau nggak.
  // try/catch: kalau gagal ambil profil, layout tetap tampil (menu admin disembunyiin),
  // error-nya biar ditangkep error.jsx di halaman.
  let isAdmin = false
  let jumlahMenunggu = 0 // angka merah di menu Admin: pengajuan + lembur yang belum diputus
  try {
    const profil = await ambilProfil()
    isAdmin = profil.role === 'admin'
    if (isAdmin) jumlahMenunggu = await ambilJumlahMenunggu()
  } catch {
    isAdmin = false
  }

  return (
    <div className="mx-auto min-h-screen max-w-md px-5 pb-36 pt-6">
      {children}
      <BottomNav isAdmin={isAdmin} jumlahMenunggu={jumlahMenunggu} />
    </div>
  )
}
