'use client'

import { useSyncExternalStore } from 'react'

// Antrean absen offline, disimpen di localStorage HP.
// Isinya array: { id, userId, jenis: 'masuk'|'pulang', waktu, lat, lng, gagal? }
// public/offline.html nulis ke tempat & format yang SAMA. Ubah di sini = ubah di sana juga.
const KUNCI = 'hadir-antrean'
export const KUNCI_USER = 'hadir-user' // { id, nama } yang terakhir login, dibaca offline.html

const uraikan = (teks) => {
  try {
    return JSON.parse(teks) ?? []
  } catch {
    return [] // isinya rusak -> anggap kosong
  }
}
const bacaTeks = () => {
  try {
    return localStorage.getItem(KUNCI) ?? '[]'
  } catch {
    return '[]' // localStorage diblokir browser
  }
}

export const bacaAntrean = () => uraikan(bacaTeks())

function tulis(daftar) {
  localStorage.setItem(KUNCI, JSON.stringify(daftar))
  window.dispatchEvent(new Event(KUNCI)) // kasih tau komponen yang lagi nampilin antrean
}

export function tambahAntrean(item) {
  tulis([...bacaAntrean(), { id: crypto.randomUUID(), ...item }])
}
export function hapusAntrean(id) {
  tulis(bacaAntrean().filter((a) => a.id !== id))
}
export function tandaiGagal(id, pesan) {
  tulis(bacaAntrean().map((a) => (a.id === id ? { ...a, gagal: pesan } : a)))
}

// useSyncExternalStore = cara resmi React buat "nempel" ke data di luar React (di sini localStorage).
// Data berubah -> komponen otomatis digambar ulang. Di server hasilnya selalu kosong.
export function useAntrean(userId) {
  const teks = useSyncExternalStore(
    (kabari) => {
      window.addEventListener(KUNCI, kabari)
      window.addEventListener('storage', kabari) // berubah dari tab lain
      return () => {
        window.removeEventListener(KUNCI, kabari)
        window.removeEventListener('storage', kabari)
      }
    },
    bacaTeks,
    () => '[]',
  )
  return uraikan(teks).filter((a) => a.userId === userId)
}
