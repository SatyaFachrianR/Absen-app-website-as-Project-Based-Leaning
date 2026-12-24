import PengajuanView from './PengajuanView.jsx'
import { ambilPengajuan, ambilUserId } from '../../../lib/data.js'

// searchParams = isi setelah "?" di alamat. Contoh /pengajuan?jenis=cuti -> { jenis: 'cuti' }
// Di Next 16 bentuknya Promise, jadi harus di-await.
export default async function PengajuanPage({ searchParams }) {
  const { jenis } = await searchParams
  const [userId, pengajuan] = await Promise.all([ambilUserId(), ambilPengajuan()])

  return <PengajuanView userId={userId} pengajuan={pengajuan} jenisAwal={jenis} />
}
