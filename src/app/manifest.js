// Web App Manifest = "KTP" aplikasi: nama, ikon, warna.
// Next otomatis nyajiin ini di /manifest.webmanifest dan masang <link>-nya.
// Dengan ini + service worker, app bisa di-install ke layar utama HP (PWA).
export default function manifest() {
  return {
    name: 'hadir. Absen Outlet',
    short_name: 'hadir.',
    description: 'Absen, izin, dan slip gaji karyawan outlet',
    lang: 'id',
    start_url: '/home',
    display: 'standalone', // kebuka tanpa bar alamat browser, kayak app biasa
    background_color: '#0A0A0A',
    theme_color: '#0A0A0A',
    icons: [
      { src: '/icons/192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/512.png', sizes: '512x512', type: 'image/png' },
      // maskable = gambarnya dikasih jarak pinggir, biar aman dipotong bulat sama Android
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
