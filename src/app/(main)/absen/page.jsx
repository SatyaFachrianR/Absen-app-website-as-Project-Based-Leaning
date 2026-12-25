import AbsenView from './AbsenView.jsx'
import { ambilProfil, ambilStatusAbsen } from '../../../lib/data.js'

// Server: profil (buat nama & radius outlet) + kondisi absen saat ini.
// status_absen() di database yang nentuin ini shift tanggal berapa (penting buat shift malam).
export default async function AbsenPage() {
  const [profil, status] = await Promise.all([ambilProfil(), ambilStatusAbsen()])
  return <AbsenView profil={profil} status={status} />
}
