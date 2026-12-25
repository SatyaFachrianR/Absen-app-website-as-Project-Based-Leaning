// 150000 -> 'Rp 150.000'. numeric dari database datangnya bisa berupa teks, jadi di-Number() dulu.
export function formatRupiah(angka) {
  return 'Rp ' + Math.round(Number(angka)).toLocaleString('id-ID')
}
