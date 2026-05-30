import { Link } from 'react-router-dom'
import { AuthLayout } from '@/layouts/AuthLayout'

export default function AkunDitolakPage() {
  return (
    <AuthLayout>
      <div className="border border-border rounded-lg p-6 bg-card shadow-sm text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-destructive/10 flex items-center justify-center mx-auto">
          <span className="text-destructive text-xl">✕</span>
        </div>
        <div>
          <h1 className="text-xl font-semibold text-foreground">Akun Ditolak</h1>
          <p className="text-sm text-muted-foreground mt-2">
            Permintaan akun Anda telah ditolak oleh admin.
            Hubungi administrator untuk informasi lebih lanjut.
          </p>
        </div>
        <Link
          to="/login"
          className="inline-block text-sm text-primary hover:underline font-medium"
        >
          Kembali ke halaman masuk
        </Link>
      </div>
    </AuthLayout>
  )
}
