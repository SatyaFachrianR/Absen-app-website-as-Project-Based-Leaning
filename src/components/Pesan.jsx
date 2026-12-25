// Teks hasil simpan: merah kalau gagal. pesan = { teks, gagal } dari useSimpan, atau null.
export default function Pesan({ pesan }) {
  if (!pesan) return null
  return (
    <p role="status" className={`text-sm font-semibold ${pesan.gagal ? 'text-red-500' : 'text-fg'}`}>
      {pesan.gagal ? pesan.teks : `✅ ${pesan.teks}`}
    </p>
  )
}
