// Service worker = script yang jalan di belakang layar, di antara app & internet.
// Tugas di sini sengaja sedikit:
//   1. Internet mati pas buka halaman -> tampilin offline.html, bukan dinosaurus Chrome.
//   2. File statis Next (/_next/static, namanya unik tiap build) diambil dari simpanan HP.
//
// Halaman & data TIDAK disimpen. Isinya data pribadi (gaji, absen) dan harus selalu terbaru.
// HP outlet yang dipakai gantian juga nggak bakal nampilin data orang sebelumnya.

const SIMPANAN = 'hadir-v1' // ganti angkanya kalau offline.html berubah

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SIMPANAN).then((c) => c.addAll(['/offline.html', '/icons/192.png'])))
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  // Hapus simpanan versi lama
  event.waitUntil(
    caches.keys().then((semua) => Promise.all(semua.filter((k) => k !== SIMPANAN).map((k) => caches.delete(k)))),
  )
  self.clients.claim()
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return // absen, login, dll: jangan disentuh

  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('/offline.html')))
    return
  }

  const url = new URL(request.url)
  if (url.origin === self.location.origin && url.pathname.startsWith('/_next/static/')) {
    event.respondWith(
      caches.match(request).then(
        (ada) =>
          ada ??
          fetch(request).then((respon) => {
            if (respon.ok) {
              const salinan = respon.clone() // isi respon cuma bisa dibaca sekali, jadi digandain
              event.waitUntil(caches.open(SIMPANAN).then((c) => c.put(request, salinan)))
            }
            return respon
          }),
      ),
    )
  }
})
