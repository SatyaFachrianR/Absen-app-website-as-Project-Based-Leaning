// Minta lokasi HP lewat Geolocation API bawaan browser.
// API-nya gaya lama (callback), dibungkus Promise biar bisa di-await.
// Selalu berhasil (nggak pernah throw): gagal -> { lat: null, lng: null, alasan }.
// Kenapa? Absen tanpa lokasi tetap boleh, cuma dicatat "lokasi nggak kebaca".
export function ambilLokasi() {
  const gagal = (alasan) => ({ lat: null, lng: null, alasan })

  return new Promise((selesai) => {
    if (!navigator.geolocation) return selesai(gagal('HP/browser ini nggak punya GPS.'))
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => selesai({ lat: coords.latitude, lng: coords.longitude, akurasi: Math.round(coords.accuracy) }),
      (error) => selesai(gagal(error.code === error.PERMISSION_DENIED ? 'Izin lokasi ditolak.' : 'Lokasi nggak kebaca.')),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }, // maximumAge 0 = jangan pakai lokasi lama
    )
  })
}
