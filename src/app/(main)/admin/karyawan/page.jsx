import KaryawanView from './KaryawanView.jsx'
import { ambilSemuaKaryawan, ambilSemuaShift, wajibAdmin } from '../../../../lib/data.js'

export default async function KaryawanPage() {
  await wajibAdmin()
  const [karyawan, shift] = await Promise.all([ambilSemuaKaryawan(), ambilSemuaShift()])
  return <KaryawanView karyawan={karyawan} shift={shift} />
}
