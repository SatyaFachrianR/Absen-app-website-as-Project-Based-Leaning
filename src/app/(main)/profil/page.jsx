import ProfilView from './ProfilView.jsx'
import { ambilProfil } from '../../../lib/data.js'

// Server: ambil data diri, tampilannya diurus ProfilView
export default async function ProfilPage() {
  const profil = await ambilProfil()
  return <ProfilView profil={profil} />
}
