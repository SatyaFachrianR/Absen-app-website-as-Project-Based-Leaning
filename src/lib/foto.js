// Kecilin foto sebelum di-upload: maksimal 1600 px, format JPEG.
// Foto kamera HP bisa 5-10 MB, hasilnya jadi ratusan KB dan tulisannya masih kebaca.
// Bonus: digambar ulang di canvas = data tersembunyi di foto (lokasi GPS, tipe HP) ikut kebuang.
export async function kecilinFoto(file) {
  let gambar
  try {
    gambar = await createImageBitmap(file)
  } catch {
    throw new Error('Foto nggak kebaca. Pakai JPG atau PNG.')
  }
  const skala = Math.min(1, 1600 / Math.max(gambar.width, gambar.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(gambar.width * skala)
  canvas.height = Math.round(gambar.height * skala)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#FFFFFF' // JPEG nggak punya transparan. Tanpa ini PNG transparan jadi hitam.
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(gambar, 0, 0, canvas.width, canvas.height)
  const hasil = await new Promise((selesai) => canvas.toBlob(selesai, 'image/jpeg', 0.8))
  if (!hasil) throw new Error('Foto gagal diproses. Coba foto lain.')
  return hasil
}
