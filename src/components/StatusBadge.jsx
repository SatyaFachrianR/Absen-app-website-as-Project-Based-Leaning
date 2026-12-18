// Label kecil warna-warni buat status absen.
// Object "warna" dipakai kayak kamus: kasih kunci 'telat', dapet class-nya.
const warna = {
  hadir: 'bg-lime text-ink',
  telat: 'bg-amber-400 text-ink',
  izin: 'bg-sky-400 text-ink',
  alpha: 'bg-red-500 text-white',
}

export default function StatusBadge({ status }) {
  return (
    <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${warna[status]}`}>
      {status}
    </span>
  )
}
