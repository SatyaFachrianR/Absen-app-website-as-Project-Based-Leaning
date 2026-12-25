// Bikin teks CSV (tabel dalam bentuk teks, bisa dibuka di Excel).
// kolom = [['Judul kolom', (baris) => nilainya], ...]

function rapihinSel(nilai) {
  let teks = String(nilai ?? '')
  // CSV injection: teks yang diawali = + - @ dianggap RUMUS sama Excel.
  // Nama karyawan bisa diisi "=HYPERLINK(...)", jadi dikasih tanda petik biar tetap teks.
  if (typeof nilai === 'string' && /^[=+\-@\t\r]/.test(teks)) teks = "'" + teks
  // Ada ; " atau baris baru -> dibungkus kutip, kutip di dalamnya digandain
  return /[;"\n\r]/.test(teks) ? `"${teks.replaceAll('"', '""')}"` : teks
}

// Pemisahnya ";" karena Excel setelan Indonesia pakai koma buat desimal.
export function buatCsv(kolom, baris) {
  const judul = kolom.map(([nama]) => rapihinSel(nama)).join(';')
  const isi = baris.map((b) => kolom.map(([, ambil]) => rapihinSel(ambil(b))).join(';'))
  return [judul, ...isi].join('\r\n')
}

// Suruh browser download teks jadi file. '\uFEFF' (BOM) = penanda UTF-8 buat Excel.
export function downloadCsv(namaFile, teks) {
  const url = URL.createObjectURL(new Blob(['\uFEFF' + teks], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = namaFile
  link.click()
  URL.revokeObjectURL(url)
}
