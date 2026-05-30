import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { AuthLayout } from '@/layouts/AuthLayout'
import toast from 'react-hot-toast'

export default function GantiPasswordPage() {
  const { user, changePasswordAndLogout } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [generalError, setGeneralError] = useState('')
  const [loading, setLoading] = useState(false)

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFieldErrors({})
    setGeneralError('')

    if (form.newPassword !== form.confirmPassword) {
      setFieldErrors({ confirmPassword: 'Konfirmasi password tidak cocok' })
      return
    }

    setLoading(true)
    try {
      await changePasswordAndLogout(form.currentPassword, form.newPassword)
      toast.success('Password berhasil diubah. Silakan login ulang.')
      navigate('/login')
    } catch (err) {
      const apiError = err.response?.data?.error
      if (apiError?.details?.length) {
        const mapped = {}
        apiError.details.forEach((d) => { mapped[d.path] = d.message })
        setFieldErrors(mapped)
      } else if (apiError?.code === 'INVALID_CREDENTIALS') {
        setFieldErrors({ currentPassword: 'Password saat ini salah' })
      } else if (apiError?.code === 'PASSWORD_SAME_AS_OLD') {
        setFieldErrors({ newPassword: 'Password baru tidak boleh sama dengan password saat ini' })
      } else {
        setGeneralError(apiError?.message || 'Gagal mengubah password. Coba lagi.')
      }
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'w-full border border-input rounded-md px-3 py-2 text-sm bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring'

  const isForcedChange = user?.mustChangePassword

  return (
    <AuthLayout>
      <div className="border border-border rounded-lg p-6 bg-card shadow-sm space-y-6">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Ganti Password</h1>
          {isForcedChange && (
            <p className="text-sm text-amber-600 bg-amber-50 border border-amber-200 rounded-md px-3 py-2 mt-2">
              Admin mengharuskan Anda mengganti password sebelum melanjutkan.
            </p>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {generalError && (
            <div className="text-sm text-destructive bg-destructive/10 border border-destructive/20 px-3 py-2 rounded-md">
              {generalError}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground" htmlFor="currentPassword">
              Password Saat Ini
            </label>
            <input id="currentPassword" type="password" required autoComplete="current-password" className={inputClass} value={form.currentPassword} onChange={set('currentPassword')} />
            {fieldErrors.currentPassword && <p className="text-xs text-destructive">{fieldErrors.currentPassword}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground" htmlFor="newPassword">
              Password Baru
            </label>
            <input id="newPassword" type="password" required autoComplete="new-password" className={inputClass} value={form.newPassword} onChange={set('newPassword')} />
            <p className="text-xs text-muted-foreground">Min. 8 karakter, harus mengandung huruf dan angka</p>
            {fieldErrors.newPassword && <p className="text-xs text-destructive">{fieldErrors.newPassword}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground" htmlFor="confirmPassword">
              Konfirmasi Password Baru
            </label>
            <input id="confirmPassword" type="password" required autoComplete="new-password" className={inputClass} value={form.confirmPassword} onChange={set('confirmPassword')} />
            {fieldErrors.confirmPassword && <p className="text-xs text-destructive">{fieldErrors.confirmPassword}</p>}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary text-primary-foreground rounded-md px-4 py-2 text-sm font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Memproses...' : 'Ubah Password'}
          </button>
        </form>
      </div>
    </AuthLayout>
  )
}
