import OutletView from './OutletView.jsx'
import { ambilKantor, wajibAdmin } from '../../../../lib/data.js'

export default async function OutletPage() {
  await wajibAdmin()
  const kantor = await ambilKantor()
  return kantor.map((k) => <OutletView key={k.id} kantor={k} />)
}
