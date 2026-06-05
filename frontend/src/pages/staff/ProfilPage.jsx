import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'
import { PageHeader } from '@/components/shared/PageHeader'
import { useAuth } from '@/hooks/useAuth'

const ROLE_LABEL = { ADMIN: 'Admin', STAFF: 'Staff', PETUGAS: 'Petugas' }
const ROLE_CLASS = {
  ADMIN:   'bg-blue-100 text-blue-700 border-blue-200',
  STAFF:   'bg-green-100 text-green-700 border-green-200',
  PETUGAS: 'bg-orange-100 text-orange-700 border-orange-200',
}
const STATUS_LABEL = { AKTIF: 'Aktif', BELUM_VERIFIKASI: 'Belum Verifikasi', DITOLAK: 'Ditolak' }
const STATUS_CLASS = {
  AKTIF:            'bg-green-100 text-green-700 border-green-200',
  BELUM_VERIFIKASI: 'bg-amber-100 text-amber-700 border-amber-200',
  DITOLAK:          'bg-red-100 text-red-700 border-red-200',
}

function PasswordInput({ id, label, value, onChange, placeholder }) {
  const [show, setShow] = useState(false)
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-medium text-muted-foreground mb-1.5">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="w-full h-9 rounded-md border border-input bg-background px-3 pr-9 text-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        />
        <button
          type="button"
          onClick={() => setShow(v => !v)}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
        >
          {show ? <EyeOff size={14} /> : <Eye size={14} />}
        </button>
      </div>
    </div>
  )
}

function InfoRow({ label, value }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center py-3 border-b border-border last:border-0 gap-1">
      <span className="text-xs font-medium text-muted-foreground sm:w-36 shrink-0">{label}</span>
      <span className="text-sm text-foreground">{value ?? '-'}</span>
    </div>
  )
}

export default function ProfilPage() {
  const { user, changePasswordAndLogout } = useAuth()

  const [current, setCurrent]   = useState('')
  const [next, setNext]         = useState('')
  const [confirm, setConfirm]   = useState('')
  const [loading, setLoading]   = useState(false)

  const initials = user?.nama
    ? user.nama.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()
    : '?'

  async function handleSubmit(e) {
    e.preventDefault()
    if (!current.trim()) { toast.error('Password saat ini wajib diisi'); return }
    if (next.length < 8)  { toast.error('Password baru minimal 8 karakter'); return }
    if (!/[a-zA-Z]/.test(next)) { toast.error('Password baru harus mengandung huruf'); return }
    if (!/[0-9]/.test(next))    { toast.error('Password baru harus mengandung angka'); return }
    if (next !== confirm) { toast.error('Konfirmasi password tidak cocok'); return }

    setLoading(true)
    try {
      await changePasswordAndLogout(current, next)
      toast.success('Password berhasil diubah. Silakan login kembali.')
    } catch (err) {
      const msg = err.response?.data?.error?.message ?? 'Gagal mengubah password.'
      toast.error(msg)
      setLoading(false)
    }
  }

  return (
    <>
      <PageHeader title="Profil Saya" subtitle="Informasi akun dan ganti password" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">

        {/* Info Akun */}
        <div className="rounded-lg border border-border bg-card">
          <div className="px-5 py-4 border-b border-border">
            <h2 className="text-sm font-semibold text-foreground">Info Akun</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Data akun Anda (hanya bisa diubah oleh Admin)</p>
          </div>

          <div className="px-5 py-4">
            {/* Avatar */}
            <div className="flex items-center gap-4 mb-5">
              <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <span className="text-lg font-bold text-primary">{initials}</span>
              </div>
              <div>
                <p className="font-semibold text-foreground text-base leading-tight">{user?.nama}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{user?.email}</p>
              </div>
            </div>

            <InfoRow label="Nama Lengkap" value={user?.nama} />
            <InfoRow label="Email" value={user?.email} />
            <InfoRow label="Divisi" value={user?.divisi} />
            <div className="flex flex-col sm:flex-row sm:items-center py-3 border-b border-border gap-1">
              <span className="text-xs font-medium text-muted-foreground sm:w-36 shrink-0">Role</span>
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border w-fit ${ROLE_CLASS[user?.role] ?? ''}`}>
                {ROLE_LABEL[user?.role] ?? user?.role}
              </span>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center py-3 gap-1">
              <span className="text-xs font-medium text-muted-foreground sm:w-36 shrink-0">Status Akun</span>
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border w-fit ${STATUS_CLASS[user?.status] ?? ''}`}>
                {STATUS_LABEL[user?.status] ?? user?.status}
              </span>
            </div>
          </div>
        </div>

        {/* Ganti Password */}
        <div className="rounded-lg border border-border bg-card">
          <div className="px-5 py-4 border-b border-border">
            <h2 className="text-sm font-semibold text-foreground">Ganti Password</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Setelah berhasil, Anda akan otomatis keluar dan perlu login kembali</p>
          </div>

          <form onSubmit={handleSubmit} className="px-5 py-4 space-y-4">
            <PasswordInput
              id="current"
              label="Password Saat Ini"
              value={current}
              onChange={e => setCurrent(e.target.value)}
              placeholder="Masukkan password saat ini"
            />
            <PasswordInput
              id="new"
              label="Password Baru"
              value={next}
              onChange={e => setNext(e.target.value)}
              placeholder="Min. 8 karakter, huruf + angka"
            />
            <PasswordInput
              id="confirm"
              label="Konfirmasi Password Baru"
              value={confirm}
              onChange={e => setConfirm(e.target.value)}
              placeholder="Ulangi password baru"
            />

            <p className="text-xs text-muted-foreground">
              Minimal 8 karakter, mengandung huruf dan angka.
            </p>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center px-4 py-2 text-sm rounded-md bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors font-medium"
            >
              {loading ? 'Menyimpan...' : 'Ubah Password'}
            </button>
          </form>
        </div>

      </div>
    </>
  )
}
