'use client'

import { createContext, useContext, useEffect, useState } from 'react'

// Context = "papan pengumuman" yang bisa dibaca semua komponen
// tanpa harus dioper satu-satu lewat props.
const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {
  // State "theme": isinya 'dark' atau 'light'. Awalnya 'dark'.
  // localStorage (memori browser) cuma ada di browser, bukan di server Next,
  // jadi dibaca di useEffect (yang cuma jalan di browser).
  const [theme, setTheme] = useState('dark')

  // Jalan sekali pas app muncul: ambil tema yang pernah disimpan
  useEffect(() => {
    const tersimpan = localStorage.getItem('theme')
    if (tersimpan) setTheme(tersimpan)
  }, [])

  // useEffect = "kerjain ini SETIAP kali theme berubah"
  useEffect(() => {
    const html = document.documentElement // ini tag <html>
    if (theme === 'dark') {
      html.classList.add('dark')
    } else {
      html.classList.remove('dark')
    }
    localStorage.setItem('theme', theme) // simpan pilihan biar pas refresh nggak hilang
  }, [theme])

  // Function buat bolak-balik mode
  function toggleTheme() {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

// Custom hook: cara singkat buat baca papan pengumuman tadi
// Pemakaian: const { theme, toggleTheme } = useTheme()
export function useTheme() {
  return useContext(ThemeContext)
}
