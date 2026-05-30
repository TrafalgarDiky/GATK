import { Link } from 'react-router-dom'
import { AuthLayout } from '@/layouts/AuthLayout'

export default function AkunMenungguPage() {
  return (
    <AuthLayout>
      <div className="border border-border rounded-lg p-6 bg-card shadow-sm text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center mx-auto">
          <span className="text-amber-600 text-xl">⏳</span>
        </div>
        <div>
          <h1 className="text-xl font-semibold text-foreground">Akun Menunggu Verifikasi</h1>
          <p className="text-sm text-muted-foreground mt-2">
            Akun Anda telah berhasil didaftarkan dan sedang menunggu persetujuan admin.
            Anda akan dapat masuk setelah akun diverifikasi.
          </p>
        </div>
        <p className="text-xs text-muted-foreground">
          Sudah diverifikasi?{' '}
          <Link to="/login" className="text-primary hover:underline font-medium">
            Coba masuk
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}
