// Service worker = script yang jalan di belakang layar, di antara app & internet.
// Tugasnya:
//   1. Internet mati pas buka halaman -> nampilin offline.html (bisa absen dari situ).
//   2. File statis Next (/_next/static, namanya unik tiap build) diambil dari simpanan HP.
//   3. Nampilin notifikasi yang dikirim server, biarpun app-nya lagi ditutup.
//
// Halaman & data TIDAK disimpen. Isinya data pribadi (gaji, absen) dan harus selalu terbaru.
// HP outlet yang dipakai gantian juga nggak bakal nampilin data orang sebelumnya.

const SIMPANAN = 'hadir-v2' // ganti angkanya kalau offline.html berubah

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
  const bolehDisimpen = url.pathname.startsWith('/_next/static/') || url.pathname === '/icons/192.png'
  if (url.origin === self.location.origin && bolehDisimpen) {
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

// Notifikasi dateng dari server (src/app/api/notifikasi)
self.addEventListener('push', (event) => {
  const { judul, isi, alamat } = event.data.json()
  event.waitUntil(
    self.registration.showNotification(judul, { body: isi, icon: '/icons/192.png', data: { alamat } }),
  )
})

// Notifikasinya ditekan -> buka halamannya. App udah kebuka? Pakai jendela itu aja.
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const { alamat } = event.notification.data
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then(async ([jendela]) => {
      if (!jendela) return self.clients.openWindow(alamat)
      await jendela.focus()
      return jendela.navigate(alamat)
    }),
  )
})
