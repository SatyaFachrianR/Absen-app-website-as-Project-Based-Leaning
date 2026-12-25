// Label kecil warna-warni buat status absen.
// Object "warna" dipakai kayak kamus: kasih kunci 'telat', dapet class-nya.
const warna = {
  hadir: 'bg-accent text-on-accent',
  telat: 'bg-amber-400 text-ink',
  izin: 'bg-sky-400 text-ink',
  alpha: 'bg-red-500 text-white',
  libur: 'bg-line text-fg',
  // status pengajuan
  pending: 'bg-neutral-400 text-ink',
  ok: 'bg-accent text-on-accent',
  tolak: 'bg-red-500 text-white',
}

// Tulisan yang ditampilin. Yang nggak ada di sini, tampil apa adanya.
const label = {
  ok: 'disetujui',
  tolak: 'ditolak',
}

export default function StatusBadge({ status }) {
  return (
    <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${warna[status]}`}>
      {label[status] ?? status}
    </span>
  )
}
