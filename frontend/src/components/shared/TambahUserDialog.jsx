import { useState } from 'react'
import { Copy, Check, UserPlus } from 'lucide-react'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { ErrorAlert } from '@/components/shared/ErrorAlert'
import { useCreateUser } from '@/hooks/useUsers'

// Sesuai backend createUserSchema: divisi enum & role hanya STAFF / PETUGAS.
// Admin baru dibuat dengan mengubah role user yang sudah ada di Detail User.
const DIVISI_OPTIONS = ['HR', 'Finance', 'GA', 'IT', 'Marketing', 'Accounting', 'Legal', 'Lainnya']
const ROLE_OPTIONS   = [{ value: 'STAFF', label: 'Staff' }, { value: 'PETUGAS', label: 'Petugas' }]
const ROLE_LABEL     = { ADMIN: 'Admin', STAFF: 'Staff', PETUGAS: 'Petugas' }
const EMPTY_FORM     = { nama: '', email: '', divisi: '', role: '' }

// ── Styles (selaras dengan dialog Tambah Barang) ──────────────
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
function fi(e) { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3.5px rgba(37,99,235,.14)' }
function bl(e) { e.target.style.borderColor = '#e4e8ee'; e.target.style.boxShadow = 'none' }

function Field({ label, hint, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
      <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#3c4658' }}>
        {label}<span style={{ color: '#c0341b', marginLeft: '2px' }}>*</span>
      </label>
      {children}
      {hint && <span style={{ fontSize: '11.5px', color: '#6b7689' }}>{hint}</span>}
    </div>
  )
}

function DialogBtn({ onClick, type = 'button', variant = 'outline', disabled, children, ...rest }) {
  const bg = variant === 'primary' ? (disabled ? '#98a2b3' : '#2563eb') : '#fff'
  const color = variant === 'primary' ? '#fff' : '#0e1726'
  const border = variant === 'primary' ? 'none' : '1px solid #e4e8ee'
  return (
    <button
      type={type} onClick={onClick} disabled={disabled} {...rest}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: '7px',
        height: '40px', padding: '0 18px', borderRadius: '10px', border,
        background: bg, color, fontSize: '13.5px', fontWeight: 600,
        cursor: disabled ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
        transition: 'background .15s',
        boxShadow: variant === 'primary' ? '0 1px 2px rgba(37,99,235,.25)' : 'none',
      }}
      onMouseEnter={e => { if (disabled) return; e.currentTarget.style.background = variant === 'primary' ? '#1d4fd7' : '#f7f9fb' }}
      onMouseLeave={e => { if (disabled) return; e.currentTarget.style.background = bg }}
    >
      {children}
    </button>
  )
}

/**
 * Pop-up Tambah User (POST /api/v1/users, ADMIN only).
 *
 * Mount dengan `key` berbeda tiap dibuka agar state form selalu bersih.
 * Setelah sukses, password sementara ditampilkan sekali; dialog hanya bisa
 * ditutup lewat tombol (bukan klik luar) agar password tidak hilang tak sengaja.
 *
 * @param {{ open: boolean, onOpenChange: (open: boolean) => void, onViewDetail?: (id: string) => void }} props
 */
export function TambahUserDialog({ open, onOpenChange, onViewDetail }) {
  const { mutate, isPending } = useCreateUser()

  const [form, setForm]         = useState(EMPTY_FORM)
  const [apiError, setApiError] = useState(null)
  const [created, setCreated]   = useState(null)
  const [copied, setCopied]     = useState(false)

  const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }))

  function handleOpenChange(next) {
    if (!next && (created || isPending)) return
    onOpenChange(next)
  }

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

  const title    = created ? 'User Berhasil Dibuat' : 'Tambah User'
  const subtitle = created
    ? 'Sampaikan password sementara ini kepada pengguna'
    : 'Akun langsung aktif. Password sementara dibuat otomatis.'

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={!created}
        style={{
          maxWidth: '480px', padding: 0, borderRadius: '18px',
          border: '1px solid #e4e8ee', boxShadow: '0 24px 60px -18px rgba(14,23,38,.34)',
          overflow: 'hidden', gap: 0,
          display: 'flex', flexDirection: 'column', maxHeight: '90vh',
        }}
      >
        {/* Header */}
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #eef1f5', paddingRight: '52px', flexShrink: 0, display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{
            width: '36px', height: '36px', borderRadius: '10px', flexShrink: 0,
            background: created ? '#dcfce7' : '#eaf1fe', color: created ? '#15803d' : '#2563eb',
            display: 'grid', placeItems: 'center',
          }}>
            {created ? <Check size={18} /> : <UserPlus size={18} />}
          </span>
          <div>
            <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: '#0e1726' }}>{title}</h3>
            <p style={{ margin: '3px 0 0', fontSize: '12.5px', color: '#6b7689' }}>{subtitle}</p>
          </div>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '22px 24px' }}>
          {created ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <p style={{ margin: 0, fontSize: '14.5px', fontWeight: 700, color: '#0e1726' }}>{created.user.nama}</p>
                <p style={{ margin: '3px 0 0', fontSize: '12.5px', color: '#6b7689' }}>
                  <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>{created.user.email}</span>
                  {' · '}{ROLE_LABEL[created.user.role] ?? created.user.role}{' · '}{created.user.divisi}
                </p>
              </div>

              <div style={{
                borderRadius: '12px', border: '1px solid #f3dca0', background: '#fcefcf',
                padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px',
              }}>
                <p style={{ margin: 0, fontSize: '11px', fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: '#b45309' }}>
                  Password Sementara
                </p>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                  <span style={{ fontSize: '24px', fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, letterSpacing: '.12em', color: '#0e1726' }}>
                    {created.tempPassword}
                  </span>
                  <button
                    onClick={copyPassword}
                    title="Salin password"
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: '5px', flexShrink: 0,
                      height: '32px', padding: '0 11px', borderRadius: '8px',
                      border: '1px solid #f3dca0', background: '#fff', color: '#b45309',
                      fontSize: '12px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
                    }}
                  >
                    {copied ? <><Check size={13} /> Tersalin</> : <><Copy size={13} /> Salin</>}
                  </button>
                </div>
                <p style={{ margin: 0, fontSize: '12px', color: '#b45309' }}>
                  Hanya ditampilkan sekali. Pengguna wajib mengganti password saat login pertama.
                </p>
              </div>
            </div>
          ) : (
            <form id="form-tambah-user" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {apiError && <ErrorAlert message={apiError.message} details={apiError.details} />}

              <Field label="Nama Lengkap">
                <input
                  value={form.nama} onChange={set('nama')} placeholder="Minimal 3 karakter"
                  minLength={3} maxLength={100} required autoFocus
                  style={inputStyle} onFocus={fi} onBlur={bl}
                />
              </Field>
              <Field label="Email" hint="Dipakai untuk login. Tidak dapat diubah setelah dibuat.">
                <input
                  type="email" value={form.email} onChange={set('email')} placeholder="email@perusahaan.com" required
                  style={{ ...inputStyle, fontFamily: "'JetBrains Mono', monospace" }} onFocus={fi} onBlur={bl}
                />
              </Field>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <Field label="Divisi">
                  <select value={form.divisi} onChange={set('divisi')} required style={selectStyle} onFocus={fi} onBlur={bl}>
                    <option value="">Pilih divisi…</option>
                    {DIVISI_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </Field>
                <Field label="Role">
                  <select value={form.role} onChange={set('role')} required style={selectStyle} onFocus={fi} onBlur={bl}>
                    <option value="">Pilih role…</option>
                    {ROLE_OPTIONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                  </select>
                </Field>
              </div>
              <p style={{
                margin: 0, fontSize: '12px', color: '#3c4658', lineHeight: 1.5,
                background: '#f7f9fb', border: '1px solid #eef1f5', borderRadius: '10px', padding: '10px 12px',
              }}>
                Untuk menjadikan user sebagai <b>Admin</b>, buat sebagai Staff lalu ubah role-nya di Detail User.
              </p>
            </form>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '14px 24px', borderTop: '1px solid #eef1f5',
          background: '#f7f9fb', display: 'flex', gap: '10px', justifyContent: 'flex-end',
          flexShrink: 0, flexWrap: 'wrap',
        }}>
          {created ? (
            <>
              <DialogBtn onClick={resetForm}>Tambah Lagi</DialogBtn>
              {onViewDetail && (
                <DialogBtn onClick={() => onViewDetail(created.user.id)}>Lihat Detail</DialogBtn>
              )}
              <DialogBtn variant="primary" onClick={() => onOpenChange(false)}>Selesai</DialogBtn>
            </>
          ) : (
            <>
              <DialogBtn onClick={() => onOpenChange(false)} disabled={isPending}>Batal</DialogBtn>
              <DialogBtn type="submit" form="form-tambah-user" variant="primary" disabled={isPending}>
                {isPending ? 'Membuat…' : <><UserPlus size={15} /> Buat User</>}
              </DialogBtn>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
