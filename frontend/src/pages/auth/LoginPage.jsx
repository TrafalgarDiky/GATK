import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { AuthLayout } from '@/layouts/AuthLayout'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(form.email, form.password)
      // PublicRoute handles redirect to dashboard based on role + mustChangePassword
    } catch (err) {
      const code = err.response?.data?.error?.code
      if (code === 'ACCOUNT_NOT_ACTIVE') {
        navigate('/akun-menunggu')
        return
      }
      if (code === 'ACCOUNT_REJECTED') {
        navigate('/akun-ditolak')
        return
      }
      setError(err.response?.data?.error?.message || 'Login gagal. Periksa email dan password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <div className="border border-border rounded-lg p-6 bg-card shadow-sm space-y-6">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Masuk</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Masukkan kredensial Anda</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="text-sm text-destructive bg-destructive/10 border border-destructive/20 px-3 py-2 rounded-md">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              placeholder="nama@perusahaan.com"
              value={form.email}
              onChange={set('email')}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              required
              className="w-full border border-input rounded-md px-3 py-2 text-sm bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              value={form.password}
              onChange={set('password')}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary text-primary-foreground rounded-md px-4 py-2 text-sm font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Memproses...' : 'Masuk'}
          </button>
        </form>

        <p className="text-sm text-muted-foreground text-center">
          Belum punya akun?{' '}
          <Link to="/register" className="text-primary hover:underline font-medium">
            Daftar
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}
