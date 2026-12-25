// Rapihin nomor HP ke 1 format: 62xxxxxxxxxx (format yang disimpen di database).
// '0812-3456-7890', '+62 812 3456 7890', '81234567890' -> '6281234567890'
// Bukan nomor HP -> null.
export function rapihinTelepon(teks) {
  const angka = String(teks ?? '').replace(/\D/g, '') // \D = semua yang BUKAN angka
  let hasil = angka
  if (angka.startsWith('0')) hasil = '62' + angka.slice(1)
  else if (angka.startsWith('8')) hasil = '62' + angka
  return /^62[0-9]{8,13}$/.test(hasil) ? hasil : null
}
