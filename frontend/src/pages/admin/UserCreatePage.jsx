import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Copy } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { ErrorAlert } from '@/components/shared/ErrorAlert'
import { useCreateUser } from '@/hooks/useUsers'

const DIVISI_OPTIONS = ['HR', 'Finance', 'GA', 'IT', 'Marketing', 'Accounting', 'Legal', 'Lainnya']
const ROLE_OPTIONS   = [{ value: 'STAFF', label: 'Staff' }, { value: 'PETUGAS', label: 'Petugas' }]
const EMPTY_FORM     = { nama: '', email: '', divisi: '', role: '' }
const inputCls       = 'w-full px-3 py-2 text-sm border border-input rounded-md bg-background focus:outline-none focus:ring-1 focus:ring-ring'

function Field({ label, required, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-foreground mb-1">
        {label}{required && <span className="text-destructive ml-0.5">*</span>}
      </label>
      {children}
    </div>
  )
}

export default function UserCreatePage() {
  const navigate = useNavigate()
  const { mutate, isPending } = useCreateUser()

  const [form, setForm]         = useState(EMPTY_FORM)
  const [apiError, setApiError] = useState(null)
  const [created, setCreated]   = useState(null)
  const [copied, setCopied]     = useState(false)

  const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }))

  function handleSubmit(e) {
    e.preventDefault()
    setApiError(null)
    mutate(form, {
      onSuccess: (data) => setCreated(data),
      onError:   (err)  => setApiError(err.response?.data?.error),
    })
  }

  function copyPassword() {
    navigator.clipboard.writeText(created.tempPassword).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  if (created) {
    return (
      <>
        <PageHeader title="User Berhasil Dibuat" subtitle="Sampaikan password sementara ini kepada pengguna" />
        <div className="max-w-md space-y-4">
          <div className="rounded-lg border border-green-200 bg-green-50 p-6 space-y-4">
            <div>
              <p className="text-sm font-medium text-green-800">{created.user.nama}</p>
              <p className="text-xs text-green-700">{created.user.email} — {created.user.role}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                Password Sementara
              </p>
              <div className="flex items-center gap-3">
                <span className="text-3xl font-mono font-bold tracking-widest text-foreground">
                  {created.tempPassword}
                </span>
                <button
                  onClick={copyPassword}
                  className="p-2 rounded-md border border-green-300 hover:bg-green-100 transition-colors"
                  title="Salin password"
                >
                  <Copy size={14} />
                </button>
              </div>
              {copied && <p className="text-xs text-green-600 mt-1">Tersalin!</p>}
            </div>
            <p className="text-xs text-amber-700 font-medium bg-amber-50 border border-amber-200 rounded px-3 py-2">
              Password ini hanya ditampilkan sekali. Pengguna wajib mengganti password saat pertama login.
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => navigate(`/admin/users/${created.user.id}`)}
              className="px-4 py-2 text-sm rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              Lihat Detail
            </button>
            <button
              onClick={() => { setCreated(null); setForm(EMPTY_FORM) }}
              className="px-4 py-2 text-sm rounded-md border border-input bg-background hover:bg-accent transition-colors"
            >
              Tambah Lagi
            </button>
            <button
              onClick={() => navigate('/admin/users')}
              className="px-4 py-2 text-sm rounded-md border border-input bg-background hover:bg-accent transition-colors"
            >
              Ke Daftar
            </button>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="Tambah User"
        subtitle="Buat akun pengguna baru (STAFF atau PETUGAS)"
        action={
          <button onClick={() => navigate('/admin/users')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-input bg-background text-sm hover:bg-accent transition-colors">
            <ArrowLeft size={14} /> Kembali
          </button>
        }
      />
      <div className="max-w-md">
        <div className="rounded-lg border border-border bg-card p-6">
          {apiError && <div className="mb-4"><ErrorAlert message={apiError.message} details={apiError.details} /></div>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <Field label="Nama Lengkap" required>
              <input value={form.nama} onChange={set('nama')} placeholder="min 3 karakter"
                minLength={3} maxLength={100} className={inputCls} required />
            </Field>
            <Field label="Email" required>
              <input type="email" value={form.email} onChange={set('email')}
                placeholder="email@perusahaan.com" className={inputCls} required />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Divisi" required>
                <select value={form.divisi} onChange={set('divisi')} className={inputCls} required>
                  <option value="">Pilih...</option>
                  {DIVISI_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </Field>
              <Field label="Role" required>
                <select value={form.role} onChange={set('role')} className={inputCls} required>
                  <option value="">Pilih...</option>
                  {ROLE_OPTIONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
              </Field>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => navigate('/admin/users')} disabled={isPending}
                className="px-4 py-2 text-sm rounded-md border border-input bg-background hover:bg-accent transition-colors disabled:opacity-50">
                Batal
              </button>
              <button type="submit" disabled={isPending}
                className="px-4 py-2 text-sm rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50">
                {isPending ? 'Membuat...' : 'Buat User'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  )
}
