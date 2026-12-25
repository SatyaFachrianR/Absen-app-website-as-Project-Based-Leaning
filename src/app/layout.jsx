import { Plus_Jakarta_Sans } from 'next/font/google'
import './globals.css'
import DaftarServiceWorker from '../components/DaftarServiceWorker.jsx'
import { ThemeProvider } from '../context/ThemeContext.jsx'

// Root layout = pengganti index.html + main.jsx di Vite.
// Semua halaman di app dibungkus file ini.

// next/font = Next yang download font-nya, jadi nggak perlu <link> Google Fonts manual.
// "variable" bikin CSS variable --font-jakarta yang dipakai di globals.css
const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
})

// metadata = isi <title> dan <link rel="icon"> versi Next
export const metadata = {
  title: 'hadir.',
  icons: { icon: '/favicon.svg', apple: '/icons/apple.png' }, // apple = ikon buat iPhone
}

// Warna bar atas HP
export const viewport = { themeColor: '#0A0A0A' }

// Script kecil yang jalan SEBELUM halaman tampil:
// baca tema dari localStorage, pasang class "dark" di <html>.
// Tujuannya biar layar nggak kedip putih dulu pas dibuka.
const scriptTema = `
  try {
    if ((localStorage.getItem('theme') || 'dark') === 'dark') {
      document.documentElement.classList.add('dark')
    }
  } catch (e) {}
`

export default function RootLayout({ children }) {
  return (
    // suppressHydrationWarning: class "dark" dipasang script di atas, jadi wajar beda sama hasil server
    <html lang="id" className={jakarta.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: scriptTema }} />
      </head>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
        <DaftarServiceWorker />
      </body>
    </html>
  )
}
