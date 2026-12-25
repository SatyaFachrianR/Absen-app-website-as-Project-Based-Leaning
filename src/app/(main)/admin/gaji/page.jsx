import GajiAdminView from './GajiAdminView.jsx'
import PilihBulan from '../../../../components/PilihBulan.jsx'
import { ambilGajiSemua, wajibAdmin } from '../../../../lib/data.js'
import { bulanIni, cekBulan } from '../../../../lib/waktu.js'

export default async function GajiAdminPage({ searchParams }) {
  await wajibAdmin()
  const { bulan: teks } = await searchParams
  const bulan = cekBulan(teks)
  const { hitungan, slip } = await ambilGajiSemua(bulan)
  return (
    <>
      <PilihBulan alamat="/admin/gaji" bulan={bulan} />
      <GajiAdminView key={bulan} bulan={bulan} berjalan={bulan === bulanIni()} hitungan={hitungan} slip={slip} />
    </>
  )
}
