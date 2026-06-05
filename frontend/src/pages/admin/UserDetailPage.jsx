import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import toast from 'react-hot-toast'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { ErrorAlert } from '@/components/shared/ErrorAlert'
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton'
import {
  useUserById, useUpdateUser, useVerifyUser,
  useRejectUser, useResetPassword, useDeleteUser,
} from '@/hooks/useUsers'

const DIVISI_OPTIONS = ['HR', 'Finance', 'GA', 'IT', 'Marketing', 'Accounting', 'Legal', 'Lainnya']
const ROLE_OPTIONS   = ['STAFF', 'ADMIN', 'PETUGAS']

const DELETE_ERR = {
  CANNOT_DELETE_SELF: 'Anda tidak dapat menghapus akun sendiri.',
  LAST_ADMIN:         'Admin terakhir tidak boleh dihapus.',
  USER_IN_USE:        'User masih direferensi data transaksi.',
}

const CONFIRM_META = {
  verify: { title: 'Verifikasi User?', btn: 'Verifikasi', variant: 'positive' },
  reject: { title: 'Tolak User?',      btn: 'Tolak',      variant: 'destructive' },
  delete: { title: 'Hapus User?',      btn: 'Hapus',      variant: 'destructive' },
}

// ── Shared input style ────────────────────────────────────────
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

function Field({ label, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
      <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#3c4658' }}>{label}</label>
      {children}
    </div>
  )
}

export default function UserDetailPage() {
  const { id }    = useParams()
  const navigate  = useNavigate()

  const { data: user, isLoading, error } = useUserById(id)

  const [form, setForm]            = useState({ nama: '', divisi: '', role: '' })
  const [apiError, setApiError]    = useState(null)
  const [tempPassword, setTempPwd] = useState(null)
  const [confirm, setConfirm]      = useState(null)

  const update     = useUpdateUser()
  const verify     = useVerifyUser()
  const reject     = useRejectUser()
  const resetPwd   = useResetPassword()
  const deleteUser = useDeleteUser()

  useEffect(() => {
    if (user) setForm({ nama: user.nama, divisi: user.divisi, role: user.role })
  }, [user])

  const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }))

  function handleSave(e) {
    e.preventDefault()
    setApiError(null)
    update.mutate({ id, body: form }, {
      onSuccess: () => toast.success('User berhasil diperbarui'),
      onError:   (err) => setApiError(err.response?.data?.error),
    })
  }

  function handleReset() {
    resetPwd.mutate(id, {
      onSuccess: (data) => { setTempPwd(data.tempPassword); toast.success('Password berhasil direset') },
      onError:   (err)  => toast.error(err.response?.data?.error?.message ?? 'Reset gagal'),
    })
  }

  function handleConfirm() {
    const errFn = (err) => { setConfirm(null); toast.error(err.response?.data?.error?.message ?? 'Gagal') }
    if (confirm === 'verify') {
      verify.mutate(id, { onSuccess: () => { setConfirm(null); toast.success('User berhasil diverifikasi') }, onError: errFn })
    } else if (confirm === 'reject') {
      reject.mutate(id, { onSuccess: () => { setConfirm(null); toast.success('User ditolak') }, onError: errFn })
    } else if (confirm === 'delete') {
      deleteUser.mutate(id, {
        onSuccess: () => navigate('/admin/users'),
        onError: (err) => {
          const code = err.response?.data?.error?.code
          setConfirm(null)
          toast.error(DELETE_ERR[code] ?? 'Gagal menghapus user')
        },
      })
    }
  }

  if (isLoading) return <LoadingSkeleton variant="card" />
  if (error || !user) {
    return <ErrorAlert message={error?.response?.data?.error?.message ?? 'User tidak ditemukan'} />
  }

  const isPending = verify.isPending || reject.isPending || deleteUser.isPending
  const meta = CONFIRM_META[confirm] ?? {}

  return (
    <>
      <PageHeader
        title="Detail User"
        subtitle={user.email}
        action={
          <button
            onClick={() => navigate('/admin/users')}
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
        }
      />

      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '560px' }}>

        {/* Edit card */}
        <div style={{ background: '#fff', border: '1px solid #e4e8ee', borderRadius: '13px', boxShadow: '0 1px 2px rgba(14,23,38,.05), 0 1px 3px rgba(14,23,38,.04)' }}>
          <div style={{ padding: '18px 22px', borderBottom: '1px solid #eef1f5', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p style={{ margin: 0, fontSize: '12px', color: '#6b7689' }}>Email (tidak dapat diubah)</p>
              <p style={{ margin: '2px 0 0', fontSize: '13.5px', fontWeight: 600, color: '#0e1726', fontFamily: "'JetBrains Mono', monospace" }}>{user.email}</p>
            </div>
            <StatusBadge type="akun" value={user.statusAkun} />
          </div>

          <div style={{ padding: '20px 22px' }}>
            {apiError && <div style={{ marginBottom: '16px' }}><ErrorAlert message={apiError.message} details={apiError.details} /></div>}

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <Field label="Nama">
                <input
                  value={form.nama} onChange={set('nama')} minLength={3} maxLength={100} required
                  style={inputStyle} onFocus={focus} onBlur={blur}
                />
              </Field>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <Field label="Divisi">
                  <select value={form.divisi} onChange={set('divisi')} style={selectStyle} onFocus={focus} onBlur={blur}>
                    {DIVISI_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </Field>
                <Field label="Role">
                  <select value={form.role} onChange={set('role')} style={selectStyle} onFocus={focus} onBlur={blur}>
                    {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </Field>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '4px' }}>
                <button
                  type="submit"
                  disabled={update.isPending}
                  style={{
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    height: '40px', padding: '0 16px', borderRadius: '10px', border: 'none',
                    background: update.isPending ? '#98a2b3' : '#2563eb', color: '#fff',
                    fontSize: '13.5px', fontWeight: 600, cursor: update.isPending ? 'not-allowed' : 'pointer',
                    transition: 'background .15s', fontFamily: 'inherit',
                  }}
                  onMouseEnter={e => !update.isPending && (e.currentTarget.style.background = '#1d4fd7')}
                  onMouseLeave={e => !update.isPending && (e.currentTarget.style.background = '#2563eb')}
                >
                  {update.isPending ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Temp password panel */}
        {tempPassword && (
          <div style={{
            borderRadius: '10px', border: '1px solid #f3dca0', background: '#fcefcf',
            padding: '16px', display: 'flex', flexDirection: 'column', gap: '6px',
          }}>
            <p style={{ margin: 0, fontSize: '11px', fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: '#b45309' }}>Password Sementara</p>
            <p style={{ margin: 0, fontSize: '24px', fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, letterSpacing: '.12em', color: '#0e1726' }}>{tempPassword}</p>
            <p style={{ margin: 0, fontSize: '12px', color: '#b45309' }}>Ditampilkan sekali. Pengguna wajib ganti password saat login pertama.</p>
          </div>
        )}

        {/* Actions card */}
        <div style={{ background: '#fff', border: '1px solid #e4e8ee', borderRadius: '13px', padding: '20px 22px', boxShadow: '0 1px 2px rgba(14,23,38,.05), 0 1px 3px rgba(14,23,38,.04)' }}>
          <p style={{ margin: '0 0 14px', fontSize: '15px', fontWeight: 700, color: '#0e1726' }}>Tindakan</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {user.statusAkun === 'BELUM_VERIFIKASI' && (
              <>
                <ActionBtn
                  label="Verifikasi"
                  bg="#15803d" bgHover="#126e34"
                  onClick={() => setConfirm('verify')}
                />
                <ActionBtn
                  label="Tolak"
                  bg="#fff" bgHover="#fce4df"
                  color="#c0341b" border="1px solid #f4c2b8"
                  onClick={() => setConfirm('reject')}
                />
              </>
            )}
            {user.statusAkun !== 'BELUM_VERIFIKASI' && (
              <>
                <ActionBtn
                  label={resetPwd.isPending ? 'Mereset...' : 'Reset Password'}
                  bg="#fff" bgHover="#f7f9fb"
                  color="#3c4658" border="1px solid #e4e8ee"
                  disabled={resetPwd.isPending}
                  onClick={handleReset}
                />
                <ActionBtn
                  label="Hapus User"
                  bg="#c0341b" bgHover="#a82c17"
                  onClick={() => setConfirm('delete')}
                />
              </>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={!!confirm}
        onOpenChange={() => setConfirm(null)}
        title={meta.title}
        description={
          confirm === 'delete'
            ? `Akun "${user.nama}" akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.`
            : `Akun "${user.nama}" akan ${confirm === 'verify' ? 'diaktifkan' : 'ditolak'}.`
        }
        confirmText={meta.btn}
        variant={meta.variant}
        onConfirm={handleConfirm}
        loading={isPending}
      />
    </>
  )
}

function ActionBtn({ label, bg, bgHover, color = '#fff', border = 'none', disabled, onClick }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        height: '36px', padding: '0 14px', borderRadius: '9px',
        border, background: bg, color,
        fontSize: '13px', fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'background .14s', fontFamily: 'inherit', opacity: disabled ? 0.6 : 1,
      }}
      onMouseEnter={e => !disabled && (e.currentTarget.style.background = bgHover)}
      onMouseLeave={e => !disabled && (e.currentTarget.style.background = bg)}
    >
      {label}
    </button>
  )
}
