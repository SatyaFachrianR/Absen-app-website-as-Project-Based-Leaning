'use client'

import { useEffect } from 'react'

// Daftarin public/sw.js ke browser. Nggak nampilin apa-apa (return null).
// Cuma di production: pas "npm run dev" file berubah terus, simpanan malah bikin bingung.
export default function DaftarServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {}) // gagal = app tetap jalan biasa
    }
  }, [])
  return null
}
