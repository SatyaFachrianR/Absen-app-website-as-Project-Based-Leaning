import TabAdmin from './TabAdmin.jsx'
import { wajibAdmin } from '../../../lib/data.js'

// Bingkai semua halaman /admin/...: judul + tab.
// Layout nggak selalu dijalanin ulang waktu pindah tab, jadi tiap page.jsx
// tetap manggil wajibAdmin() sendiri.
export default async function AdminLayout({ children }) {
  await wajibAdmin()
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-extrabold">Admin</h1>
      <TabAdmin />
      {children}
    </div>
  )
}
