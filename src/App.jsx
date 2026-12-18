import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Splash from './pages/Splash.jsx'
import Login from './pages/Login.jsx'
import Home from './pages/Home.jsx'
import Absen from './pages/Absen.jsx'
import Riwayat from './pages/Riwayat.jsx'
import Profil from './pages/Profil.jsx'

// App = "peta" app kita. Tiap <Route> artinya: kalau alamatnya X, tampilkan halaman Y.
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Splash />} />
      <Route path="/login" element={<Login />} />

      {/* Halaman-halaman di dalam sini pakai Layout (ada navigasi bawah) */}
      <Route element={<Layout />}>
        <Route path="/home" element={<Home />} />
        <Route path="/absen" element={<Absen />} />
        <Route path="/riwayat" element={<Riwayat />} />
        <Route path="/profil" element={<Profil />} />
      </Route>

      {/* Alamat ngawur -> balikin ke splash */}
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  )
}
