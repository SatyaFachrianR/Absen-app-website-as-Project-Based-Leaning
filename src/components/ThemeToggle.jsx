'use client'

import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../context/ThemeContext.jsx'

// Tombol bulat buat ganti mode gelap/terang
export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()

  return (
    <button
      onClick={toggleTheme}
      aria-label="Ganti mode"
      className="grid h-11 w-11 place-items-center rounded-full border border-line bg-surface transition hover:border-accent-fg"
    >
      {/* Kalau gelap tampilkan matahari, kalau terang tampilkan bulan */}
      {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
    </button>
  )
}
