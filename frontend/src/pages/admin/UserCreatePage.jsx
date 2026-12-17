import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Copy, Check, UserPlus } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { ErrorAlert } from '@/components/shared/ErrorAlert'
import { BtnPrimary, BtnOutline } from '@/components/shared/GatkUI'
import { useCreateUser } from '@/hooks/useUsers'

// Sesuai backend createUserSchema: divisi enum & role hanya STAFF / PETUGAS.
// Admin baru dibuat dengan mengubah role user yang sudah ada di halaman Detail User.
const DIVISI_OPTIONS = ['HR', 'Finance', 'GA', 'IT', 'Marketing', 'Accounting', 'Legal', 'Lainnya']
const ROLE_OPTIONS   = [{ value: 'STAFF', label: 'Staff' }, { value: 'PETUGAS', label: 'Petugas' }]
const ROLE_LABEL     = { ADMIN: 'Admin', STAFF: 'Staff', PETUGAS: 'Petugas' }
const EMPTY_FORM     = { nama: '', email: '', divisi: '', role: '' }

// ── Shared styles (selaras dengan UserDetailPage) ─────────────
const cardStyle = {
  background: '#fff', border: '1px solid #e4e8ee', borderRadius: '13px',
  boxShadow: '0 1px 2px rgba(14,23,38,.05), 0 1px 3px rgba(14,23,38,.04)',
}
const inputStyle = {
  height: '42px', padding: '0 13px', borderRadius: '10px',
  border: '1px solid #e4e8ee', background: '#fff', color: '#0e1726',
  fontSize: '13.5px', width: '100%', outline: 'none',
  transition: 'border-color .14s, box-shadow .14s', fontFamily: 'inherit',
}
const selectStyle = {
  ...inputStyle,
  padding: '0 36px 0 13px', appearance: 'none', cursor: 'pointer',
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236b7689' stroke-width='2.2' stroke-linecap='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
  backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center',
}
function focus(e) { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3.5px rgba(37,99,235,.14)' }
function blur(e)  { e.target.style.borderColor = '#e4e8ee'; e.target.style.boxShadow = 'none' }

function Field({ label, required, hint, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
      <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#3c4658' }}>
        {label}{required && <span style={{ color: '#c0341b', marginLeft: '2px' }}>*</span>}
      </label>
      {children}
      {hint && <span style={{ fontSize: '11.5px', color: '#6b7689' }}>{hint}</span>}
    </div>
  )
}

function BackButton({ onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: '6px',
        height: '36px', padding: '0 14px', borderRadius: '9px',
        border: '1px solid #e4e8ee', background: '#fff', color: '#3c4658',
        fontSize: '13px', fontWeight: 500, cursor: 'pointer',
        transition: 'background .14s', fontFamily: 'inherit',
      }}
      onMouseEnter={e => e.currentTarget.style.background = '#f7f9fb'}
      onMouseLeave={e => e.currentTarget.style.background = '#fff'}
    >
      <ArrowLeft size={14} /> Kembali
    </button>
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
    mutate(
      { ...form, nama: form.nama.trim(), email: form.email.trim() },
      {
        onSuccess: (data) => setCreated(data),
        onError:   (err)  => setApiError(err.response?.data?.error ?? { message: 'Gagal membuat user' }),
      },
    )
  }

  function copyPassword() {
    navigator.clipboard.writeText(created.tempPassword).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  function resetForm() {
    setCreated(null)
    setForm(EMPTY_FORM)
    setApiError(null)
    setCopied(false)
  }

  // ── Sukses: tampilkan password sementara (sekali saja) ──────
  if (created) {
    return (
      <>
        <PageHeader
          title="User Berhasil Dibuat"
          subtitle="Sampaikan password sementara ini kepada pengguna"
          action={<BackButton onClick={() => navigate('/admin/users')} />}
        />

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '560px' }}>
          <div style={cardStyle}>
            <div style={{ padding: '18px 22px', borderBottom: '1px solid #eef1f5' }}>
              <p style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0e1726' }}>{created.user.nama}</p>
              <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: '#6b7689', fontFamily: "'JetBrains Mono', monospace" }}>
                {created.user.email} · {ROLE_LABEL[created.user.role] ?? created.user.role} · {created.user.divisi}
              </p>
            </div>

            <div style={{ padding: '20px 22px' }}>
              <div style={{
                borderRadius: '10px', border: '1px solid #f3dca0', background: '#fcefcf',
                padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px',
              }}>
                <p style={{ margin: 0, fontSize: '11px', fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: '#b45309' }}>
                  Password Sementara
                </p>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span style={{ fontSize: '24px', fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, letterSpacing: '.12em', color: '#0e1726' }}>
                    {created.tempPassword}
                  </span>
                  <button
                    onClick={copyPassword}
                    title="Salin password"
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: '5px',
                      height: '32px', padding: '0 10px', borderRadius: '8px',
                      border: '1px solid #f3dca0', background: '#fff', color: '#b45309',
                      fontSize: '12px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
                    }}
                  >
                    {copied ? <><Check size={13} /> Tersalin</> : <><Copy size={13} /> Salin</>}
                  </button>
                </div>
                <p style={{ margin: 0, fontSize: '12px', color: '#b45309' }}>
                  Password ini hanya ditampilkan sekali. Pengguna wajib mengganti password saat login pertama.
                </p>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <BtnPrimary onClick={() => navigate(`/admin/users/${created.user.id}`)}>Lihat Detail</BtnPrimary>
            <BtnOutline onClick={resetForm}>Tambah Lagi</BtnOutline>
            <BtnOutline onClick={() => navigate('/admin/users')}>Ke Daftar User</BtnOutline>
          </div>
        </div>
      </>
    )
  }

  // ── Form tambah user ─────────────────────────────────────────
  return (
    <>
      <PageHeader
        title="Tambah User"
        subtitle="Buat akun pengguna baru (Staff atau Petugas)"
        action={<BackButton onClick={() => navigate('/admin/users')} />}
      />

      <div style={{ maxWidth: '560px' }}>
        <div style={cardStyle}>
          <div style={{ padding: '18px 22px', borderBottom: '1px solid #eef1f5', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ width: '34px', height: '34px', borderRadius: '9px', background: '#eaf1fe', color: '#2563eb', display: 'grid', placeItems: 'center' }}>
              <UserPlus size={17} />
            </span>
            <div>
              <p style={{ margin: 0, fontSize: '15px', fontWeight: 700, color: '#0e1726' }}>Data Pengguna</p>
              <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#6b7689' }}>
                Akun langsung aktif. Password sementara dibuat otomatis.
              </p>
            </div>
          </div>

          <div style={{ padding: '20px 22px' }}>
            {apiError && (
              <div style={{ marginBottom: '16px' }}>
                <ErrorAlert message={apiError.message} details={apiError.details} />
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <Field label="Nama Lengkap" required>
                <input
                  value={form.nama} onChange={set('nama')} placeholder="Minimal 3 karakter"
                  minLength={3} maxLength={100} required
                  style={inputStyle} onFocus={focus} onBlur={blur}
                />
              </Field>
              <Field label="Email" required hint="Dipakai untuk login. Tidak dapat diubah setelah dibuat.">
                <input
                  type="email" value={form.email} onChange={set('email')} placeholder="email@perusahaan.com" required
                  style={{ ...inputStyle, fontFamily: "'JetBrains Mono', monospace" }} onFocus={focus} onBlur={blur}
                />
              </Field>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <Field label="Divisi" required>
                  <select value={form.divisi} onChange={set('divisi')} required style={selectStyle} onFocus={focus} onBlur={blur}>
                    <option value="">Pilih divisi…</option>
                    {DIVISI_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </Field>
                <Field label="Role" required>
                  <select value={form.role} onChange={set('role')} required style={selectStyle} onFocus={focus} onBlur={blur}>
                    <option value="">Pilih role…</option>
                    {ROLE_OPTIONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                  </select>
                </Field>
              </div>
              <p style={{ margin: 0, fontSize: '11.5px', color: '#6b7689' }}>
                Untuk menjadikan user sebagai Admin, buat sebagai Staff lalu ubah role-nya di halaman Detail User.
              </p>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', paddingTop: '4px' }}>
                <BtnOutline onClick={() => navigate('/admin/users')} disabled={isPending}>Batal</BtnOutline>
                <BtnPrimary type="submit" disabled={isPending}>
                  {isPending ? 'Membuat…' : <><UserPlus size={15} /> Buat User</>}
                </BtnPrimary>
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  )
}
