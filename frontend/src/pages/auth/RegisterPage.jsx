import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthLayout } from '@/layouts/AuthLayout'
import { authApi } from '@/api/endpoints/auth'

// Hardcoded per backend validator — single source of truth: DIVISI_VALUES
const DIVISI_OPTIONS = ['HR', 'Finance', 'GA', 'IT']

export default function RegisterPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ nama: '', email: '', password: '', divisi: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [generalError, setGeneralError] = useState('')
  const [loading, setLoading] = useState(false)

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFieldErrors({})
    setGeneralError('')
    setLoading(true)
    try {
      await authApi.register(form)
      // After register, status = BELUM_VERIFIKASI — go to pending page
      navigate('/akun-menunggu')
    } catch (err) {
      const apiError = err.response?.data?.error
      if (apiError?.details?.length) {
        // details[]: { path, message } from Zod validation
        const mapped = {}
        apiError.details.forEach((d) => { mapped[d.path] = d.message })
        setFieldErrors(mapped)
      } else {
        setGeneralError(apiError?.message || 'Registrasi gagal. Coba lagi.')
      }
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'w-full border border-input rounded-md px-3 py-2 text-sm bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring'

  return (
    <AuthLayout>
      <div className="border border-border rounded-lg p-6 bg-card shadow-sm space-y-6">
        <div>
          <h1 className="text-xl font-semibold text-foreground">Daftar Akun</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Hanya untuk karyawan STAFF</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {generalError && (
            <div className="text-sm text-destructive bg-destructive/10 border border-destructive/20 px-3 py-2 rounded-md">
              {generalError}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground" htmlFor="nama">Nama Lengkap</label>
            <input id="nama" type="text" required className={inputClass} value={form.nama} onChange={set('nama')} />
            {fieldErrors.nama && <p className="text-xs text-destructive">{fieldErrors.nama}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground" htmlFor="email">Email</label>
            <input id="email" type="email" required autoComplete="email" className={inputClass} placeholder="nama@perusahaan.com" value={form.email} onChange={set('email')} />
            {fieldErrors.email && <p className="text-xs text-destructive">{fieldErrors.email}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground" htmlFor="password">Password</label>
            <input id="password" type="password" required autoComplete="new-password" className={inputClass} value={form.password} onChange={set('password')} />
            <p className="text-xs text-muted-foreground">Min. 8 karakter, harus mengandung huruf dan angka</p>
            {fieldErrors.password && <p className="text-xs text-destructive">{fieldErrors.password}</p>}
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground" htmlFor="divisi">Divisi</label>
            <select id="divisi" required className={inputClass} value={form.divisi} onChange={set('divisi')}>
              <option value="">Pilih divisi</option>
              {DIVISI_OPTIONS.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            {fieldErrors.divisi && <p className="text-xs text-destructive">{fieldErrors.divisi}</p>}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary text-primary-foreground rounded-md px-4 py-2 text-sm font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Memproses...' : 'Daftar'}
          </button>
        </form>

        <p className="text-sm text-muted-foreground text-center">
          Sudah punya akun?{' '}
          <Link to="/login" className="text-primary hover:underline font-medium">Masuk</Link>
        </p>
      </div>
    </AuthLayout>
  )
}
