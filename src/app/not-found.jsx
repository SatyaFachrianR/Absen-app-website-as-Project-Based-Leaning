import { redirect } from 'next/navigation'

// Alamat ngawur -> balikin ke splash (dulu <Route path="*"> di App.jsx)
export default function NotFound() {
  redirect('/')
}
