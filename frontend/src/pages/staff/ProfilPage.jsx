import { useState } from 'react'
import { Eye, EyeOff, ShieldCheck } from 'lucide-react'
import toast from 'react-hot-toast'
import { PageHeader } from '@/components/shared/PageHeader'
import { useAuth } from '@/hooks/useAuth'

const ROLE_LABEL  = { ADMIN: 'Admin', STAFF: 'Staff', PETUGAS: 'Petugas' }
const ROLE_STYLE  = {
  ADMIN:   { background: '#dceefb', color: '#1d6fb8', border: '1px solid #b3ddf5' },
  STAFF:   { background: '#dcf3e3', color: '#15803d', border: '1px solid #b7e3c4' },
  PETUGAS: { background: '#fcefcf', color: '#b45309', border: '1px solid #f3dca0' },
}
const STATUS_STYLE = {
  AKTIF:            { background: '#dcf3e3', color: '#15803d', border: '1px solid #b7e3c4' },
  BELUM_VERIFIKASI: { background: '#fcefcf', color: '#b45309', border: '1px solid #f3dca0' },
  DITOLAK:          { background: '#fce4df', color: '#c0341b', border: '1px solid #f4c2b8' },
}
const STATUS_LABEL = { AKTIF: 'Aktif', BELUM_VERIFIKASI: 'Menunggu Verifikasi', DITOLAK: 'Ditolak' }

// ── Shared sub-components ─────────────────────────────────

function Card({ children }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #e4e8ee', borderRadius: '13px', boxShadow: '0 1px 2px rgba(14,23,38,.05), 0 1px 3px rgba(14,23,38,.04)' }}>
      {children}
    </div>
  )
}

function CardHead({ title, sub }) {
  return (
    <div style={{ padding: '18px 22px', borderBottom: '1px solid #eef1f5' }}>
      <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, letterSpacing: '-.01em', color: '#0e1726' }}>{title}</h3>
      {sub && <p style={{ margin: '3px 0 0', fontSize: '12.5px', color: '#6b7689' }}>{sub}</p>}
    </div>
  )
}

function DlRow({ label, children, last }) {
  return (
    <div style={{
      display: 'grid', gridTemplateColumns: '150px 1fr', gap: '16px',
      padding: '14px 0',
      borderBottom: last ? 'none' : '1px solid #eef1f5',
      alignItems: 'center',
    }}>
      <dt style={{ color: '#6b7689', fontSize: '13px' }}>{label}</dt>
      <dd style={{ margin: 0, fontWeight: 600, fontSize: '14px', color: '#0e1726' }}>{children}</dd>
    </div>
  )
}

function Pill({ text, style }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '6px',
      height: '23px', padding: '0 9px', borderRadius: '999px',
      fontSize: '11.5px', fontWeight: 600, lineHeight: 1,
      ...style,
    }}>
      <span style={{ width: '6px', height: '6px', borderRadius: '999px', background: 'currentColor', opacity: 0.9 }} />
      {text}
    </span>
  )
}

function PwField({ id, label, value, onChange, placeholder }) {
  const [show, setShow] = useState(false)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
      <label htmlFor={id} style={{ fontSize: '12.5px', fontWeight: 600, color: '#3c4658' }}>{label}</label>
      <div style={{ position: 'relative' }}>
        <input
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          style={{
            height: '42px', padding: '0 42px 0 13px', borderRadius: '10px',
            border: '1px solid #e4e8ee', background: '#fff', color: '#0e1726',
            fontSize: '13.5px', width: '100%',
            outline: 'none', boxSizing: 'border-box',
            fontFamily: 'inherit',
            transition: 'border-color .14s, box-shadow .14s',
          }}
          onFocus={e => { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3.5px rgba(37,99,235,.14)' }}
          onBlur={e => { e.target.style.borderColor = '#e4e8ee'; e.target.style.boxShadow = 'none' }}
        />
        <button
          type="button"
          onClick={() => setShow(v => !v)}
          style={{
            position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)',
            width: '30px', height: '30px', borderRadius: '7px',
            border: 0, background: 'transparent', color: '#98a2b3',
            display: 'grid', placeItems: 'center', cursor: 'pointer',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = '#f7f9fb'; e.currentTarget.style.color = '#3c4658' }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#98a2b3' }}
        >
          {show ? <EyeOff size={14} /> : <Eye size={14} />}
        </button>
      </div>
    </div>
  )
}

// ── Page ─────────────────────────────────────────────────────

export default function ProfilPage() {
  const { user, changePasswordAndLogout } = useAuth()

  const [current, setCurrent] = useState('')
  const [next,    setNext]    = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)

  const initials = user?.nama
    ? user.nama.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase()
    : '?'

  async function handleSubmit(e) {
    e.preventDefault()
    if (!current.trim())           { toast.error('Password saat ini wajib diisi'); return }
    if (next.length < 8)           { toast.error('Password baru minimal 8 karakter'); return }
    if (!/[a-zA-Z]/.test(next))    { toast.error('Password baru harus mengandung huruf'); return }
    if (!/[0-9]/.test(next))       { toast.error('Password baru harus mengandung angka'); return }
    if (next !== confirm)          { toast.error('Konfirmasi password tidak cocok'); return }

    setLoading(true)
    try {
      await changePasswordAndLogout(current, next)
      toast.success('Password berhasil diubah. Silakan login kembali.')
    } catch (err) {
      toast.error(err.response?.data?.error?.message ?? 'Gagal mengubah password.')
      setLoading(false)
    }
  }

  return (
    <>
      <PageHeader title="Profil Saya" subtitle="Informasi akun dan keamanan" />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', alignItems: 'start' }}>

        {/* ── Info Akun ── */}
        <Card>
          <CardHead title="Info Akun" sub="Data akun Anda (hanya dapat diubah oleh Admin)" />
          <div style={{ padding: '20px 22px' }}>
            {/* Avatar row */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: '15px',
              paddingBottom: '18px', borderBottom: '1px solid #eef1f5', marginBottom: '6px',
            }}>
              <span style={{
                width: '60px', height: '60px', borderRadius: '15px',
                background: 'linear-gradient(150deg, #1f2a40, #34405c)',
                display: 'grid', placeItems: 'center',
                color: '#fff', fontWeight: 700, fontSize: '20px', letterSpacing: '.03em',
                flexShrink: 0,
              }}>
                {initials}
              </span>
              <div>
                <div style={{ fontSize: '17px', fontWeight: 700, color: '#0e1726' }}>{user?.nama}</div>
                <div style={{ fontSize: '13px', color: '#6b7689', fontFamily: "'JetBrains Mono', monospace", marginTop: '2px' }}>
                  {user?.email}
                </div>
              </div>
            </div>

            <dl style={{ display: 'flex', flexDirection: 'column' }}>
              <DlRow label="Nama Lengkap">{user?.nama}</DlRow>
              <DlRow label="Email">
                <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 500 }}>{user?.email}</span>
              </DlRow>
              <DlRow label="Divisi">{user?.divisi}</DlRow>
              <DlRow label="Role">
                <Pill text={ROLE_LABEL[user?.role] ?? user?.role} style={ROLE_STYLE[user?.role] ?? ROLE_STYLE.STAFF} />
              </DlRow>
              <DlRow label="Status Akun" last>
                <Pill text={STATUS_LABEL[user?.statusAkun] ?? 'Aktif'} style={STATUS_STYLE[user?.statusAkun] ?? STATUS_STYLE.AKTIF} />
              </DlRow>
            </dl>
          </div>
        </Card>

        {/* ── Ganti Password ── */}
        <Card>
          <CardHead title="Ganti Password" sub="Setelah berhasil, Anda akan keluar dan perlu login kembali" />
          <form onSubmit={handleSubmit} style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <PwField id="current" label="Password Saat Ini"      value={current} onChange={e => setCurrent(e.target.value)} placeholder="Masukkan password saat ini" />
            <PwField id="new"     label="Password Baru"          value={next}    onChange={e => setNext(e.target.value)}    placeholder="Min. 8 karakter, huruf + angka" />
            <PwField id="confirm" label="Konfirmasi Password Baru" value={confirm} onChange={e => setConfirm(e.target.value)} placeholder="Ulangi password baru" />

            {/* Security hint */}
            <div style={{
              background: '#f7f9fb', border: '1px solid #e4e8ee', borderRadius: '10px',
              padding: '12px 14px', display: 'flex', gap: '10px', alignItems: 'flex-start',
            }}>
              <ShieldCheck size={20} style={{ color: '#2563eb', flexShrink: 0, marginTop: '1px' }} />
              <p style={{ margin: 0, fontSize: '12.5px', color: '#6b7689' }}>
                Gunakan minimal 8 karakter, kombinasi huruf dan angka. Hindari menggunakan password yang sama dengan akun lain.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                height: '44px', borderRadius: '10px', border: 0,
                background: loading ? '#6b7689' : '#0e1726',
                color: '#fff', fontSize: '13.5px', fontWeight: 600,
                cursor: loading ? 'not-allowed' : 'pointer',
                transition: 'background .15s',
                fontFamily: 'inherit',
              }}
            >
              {loading ? 'Menyimpan...' : 'Ubah Password'}
            </button>
          </form>
        </Card>

      </div>
    </>
  )
}
