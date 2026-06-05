import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import {
  useUserById, useUpdateUser, useVerifyUser,
  useRejectUser, useResetPassword, useDeleteUser, useDeactivateUser,
} from '@/hooks/useUsers'

const DIVISI_OPTIONS = ['HR', 'Finance', 'GA', 'IT', 'Marketing', 'Accounting', 'Legal', 'Lainnya']
const ROLE_OPTIONS   = ['STAFF', 'ADMIN', 'PETUGAS']

const inputStyle = {
  height: '40px', padding: '0 12px', borderRadius: '9px',
  border: '1px solid #e4e8ee', background: '#fff', color: '#0e1726',
  fontSize: '13.5px', width: '100%', outline: 'none',
  transition: 'border-color .14s, box-shadow .14s', fontFamily: 'inherit',
  boxSizing: 'border-box',
}
const selectStyle = {
  ...inputStyle,
  padding: '0 32px 0 12px', appearance: 'none', cursor: 'pointer',
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236b7689' stroke-width='2.2' stroke-linecap='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
  backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center',
}
function focusFn(e) { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3.5px rgba(37,99,235,.14)' }
function blurFn(e)  { e.target.style.borderColor = '#e4e8ee'; e.target.style.boxShadow = 'none' }

function Field({ label, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <label style={{ fontSize: '12px', fontWeight: 600, color: '#3c4658' }}>{label}</label>
      {children}
    </div>
  )
}

function ActionBtn({ label, bg, bgHover, color = '#fff', border = 'none', disabled, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        height: '35px', padding: '0 14px', borderRadius: '8px',
        border, background: bg, color,
        fontSize: '13px', fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'background .14s', fontFamily: 'inherit', opacity: disabled ? 0.6 : 1,
        whiteSpace: 'nowrap',
      }}
      onMouseEnter={e => !disabled && (e.currentTarget.style.background = bgHover)}
      onMouseLeave={e => !disabled && (e.currentTarget.style.background = bg)}
    >
      {label}
    </button>
  )
}

const CONFIRM_META = {
  verify:     { title: 'Verifikasi User?',    btn: 'Verifikasi',   variant: 'positive' },
  reject:     { title: 'Tolak User?',         btn: 'Tolak',        variant: 'destructive' },
  deactivate: { title: 'Nonaktifkan User?',   btn: 'Nonaktifkan',  variant: 'destructive' },
  delete:     { title: 'Hapus User?',         btn: 'Hapus',        variant: 'destructive' },
}

export function UserDetailDialog({ id, open, onOpenChange }) {
  const { data: user, isLoading } = useUserById(id)

  const [form,        setForm]    = useState({ nama: '', divisi: '', role: '' })
  const [tempPwd,     setTempPwd] = useState(null)
  const [confirm,     setConfirm] = useState(null)

  const update     = useUpdateUser()
  const verify     = useVerifyUser()
  const reject     = useRejectUser()
  const deactivate = useDeactivateUser()
  const resetPwd   = useResetPassword()
  const deleteUser = useDeleteUser()

  useEffect(() => {
    if (user) setForm({ nama: user.nama, divisi: user.divisi ?? '', role: user.role })
  }, [user])

  useEffect(() => {
    if (open) setTempPwd(null)
  }, [open, id])

  if (!open) return null

  function set(key) { return e => setForm(f => ({ ...f, [key]: e.target.value })) }

  function handleSave(e) {
    e.preventDefault()
    update.mutate({ id, body: form }, {
      onSuccess: () => toast.success('User berhasil diperbarui'),
      onError: (err) => toast.error(err.response?.data?.error?.message ?? 'Gagal menyimpan'),
    })
  }

  function handleReset() {
    resetPwd.mutate(id, {
      onSuccess: (data) => { setTempPwd(data.tempPassword); toast.success('Password berhasil direset') },
      onError: (err) => toast.error(err.response?.data?.error?.message ?? 'Reset gagal'),
    })
  }

  const DELETE_ERR = {
    CANNOT_DELETE_SELF: 'Anda tidak dapat menghapus akun sendiri.',
    LAST_ADMIN: 'Admin terakhir tidak boleh dihapus.',
    USER_IN_USE: 'User masih direferensi data transaksi.',
  }

  function handleConfirm() {
    const errFn = (err) => { setConfirm(null); toast.error(err.response?.data?.error?.message ?? 'Gagal') }
    if (confirm === 'verify') {
      verify.mutate(id, { onSuccess: () => { setConfirm(null); toast.success('User diverifikasi') }, onError: errFn })
    } else if (confirm === 'reject') {
      reject.mutate(id, { onSuccess: () => { setConfirm(null); toast.success('User ditolak') }, onError: errFn })
    } else if (confirm === 'deactivate') {
      deactivate.mutate(id, { onSuccess: () => { setConfirm(null); toast.success('User dinonaktifkan') }, onError: errFn })
    } else if (confirm === 'delete') {
      deleteUser.mutate(id, {
        onSuccess: () => { setConfirm(null); onOpenChange(false); toast.success('User dihapus') },
        onError: (err) => {
          const code = err.response?.data?.error?.code
          setConfirm(null)
          toast.error(DELETE_ERR[code] ?? 'Gagal menghapus user')
        },
      })
    }
  }

  const isPending = verify.isPending || reject.isPending || deactivate.isPending || deleteUser.isPending
  const meta = CONFIRM_META[confirm] ?? {}

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent style={{
          maxWidth: '500px', padding: 0, borderRadius: '18px',
          border: '1px solid #e4e8ee',
          boxShadow: '0 24px 60px -18px rgba(14,23,38,.34)',
          overflow: 'hidden', gap: 0,
        }}>
          {/* Header */}
          <div style={{ padding: '18px 24px', borderBottom: '1px solid #eef1f5', paddingRight: '52px' }}>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0e1726' }}>Detail User</h3>
            <p style={{ margin: '2px 0 0', fontSize: '12px', color: '#6b7689' }}>
              {isLoading ? '—' : user?.email ?? '—'}
            </p>
          </div>

          {/* Body */}
          <div style={{ padding: '20px 24px', maxHeight: '65vh', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '18px' }}>
            {isLoading ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {[200, 150, 100].map(w => (
                  <div key={w} style={{ height: '13px', width: `${w}px`, background: '#f7f9fb', borderRadius: '6px' }} />
                ))}
              </div>
            ) : !user ? (
              <p style={{ margin: 0, textAlign: 'center', color: '#6b7689' }}>User tidak ditemukan.</p>
            ) : (
              <>
                {/* Email + status */}
                <div style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '12px 14px', borderRadius: '10px',
                  background: '#f7f9fb', border: '1px solid #eef1f5',
                }}>
                  <div>
                    <p style={{ margin: 0, fontSize: '11px', color: '#6b7689', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.06em' }}>Email</p>
                    <p style={{ margin: '3px 0 0', fontFamily: "'JetBrains Mono', monospace", fontWeight: 600, fontSize: '13px', color: '#0e1726' }}>{user.email}</p>
                  </div>
                  <StatusBadge type="akun" value={user.statusAkun} />
                </div>

                {/* Edit form */}
                <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <Field label="Nama">
                    <input value={form.nama} onChange={set('nama')} minLength={3} maxLength={100} required style={inputStyle} onFocus={focusFn} onBlur={blurFn} />
                  </Field>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <Field label="Divisi">
                      <select value={form.divisi} onChange={set('divisi')} style={selectStyle} onFocus={focusFn} onBlur={blurFn}>
                        {DIVISI_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
                      </select>
                    </Field>
                    <Field label="Role">
                      <select value={form.role} onChange={set('role')} style={selectStyle} onFocus={focusFn} onBlur={blurFn}>
                        {ROLE_OPTIONS.map(r => <option key={r} value={r}>{r}</option>)}
                      </select>
                    </Field>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button
                      type="submit"
                      disabled={update.isPending}
                      style={{
                        height: '38px', padding: '0 16px', borderRadius: '9px', border: 'none',
                        background: update.isPending ? '#98a2b3' : '#2563eb', color: '#fff',
                        fontSize: '13px', fontWeight: 600, cursor: update.isPending ? 'not-allowed' : 'pointer',
                        transition: 'background .15s', fontFamily: 'inherit',
                      }}
                      onMouseEnter={e => !update.isPending && (e.currentTarget.style.background = '#1d4fd7')}
                      onMouseLeave={e => !update.isPending && (e.currentTarget.style.background = '#2563eb')}
                    >
                      {update.isPending ? 'Menyimpan…' : 'Simpan Perubahan'}
                    </button>
                  </div>
                </form>

                {/* Temp password */}
                {tempPwd && (
                  <div style={{ borderRadius: '10px', border: '1px solid #f3dca0', background: '#fcefcf', padding: '14px' }}>
                    <p style={{ margin: '0 0 4px', fontSize: '11px', fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: '#b45309' }}>Password Sementara</p>
                    <p style={{ margin: '0 0 4px', fontSize: '22px', fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, letterSpacing: '.1em', color: '#0e1726' }}>{tempPwd}</p>
                    <p style={{ margin: 0, fontSize: '11.5px', color: '#b45309' }}>Ditampilkan sekali. User wajib ganti saat login pertama.</p>
                  </div>
                )}

                {/* Tindakan */}
                <div style={{ borderTop: '1px solid #eef1f5', paddingTop: '16px' }}>
                  <p style={{ margin: '0 0 10px', fontSize: '13.5px', fontWeight: 700, color: '#0e1726' }}>Tindakan</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {user.statusAkun === 'BELUM_VERIFIKASI' && (
                      <>
                        <ActionBtn label="Verifikasi" bg="#15803d" bgHover="#126e34" onClick={() => setConfirm('verify')} />
                        <ActionBtn label="Tolak" bg="#fff" bgHover="#fce4df" color="#c0341b" border="1px solid #f4c2b8" onClick={() => setConfirm('reject')} />
                      </>
                    )}
                    {user.statusAkun === 'AKTIF' && (
                      <>
                        <ActionBtn
                          label={resetPwd.isPending ? 'Mereset…' : 'Reset Password'}
                          bg="#fff" bgHover="#f7f9fb" color="#3c4658" border="1px solid #e4e8ee"
                          disabled={resetPwd.isPending}
                          onClick={handleReset}
                        />
                        <ActionBtn label="Nonaktifkan" bg="#fff" bgHover="#fcefcf" color="#b45309" border="1px solid #f3dca0" onClick={() => setConfirm('deactivate')} />
                        <ActionBtn label="Hapus User" bg="#c0341b" bgHover="#a82c17" onClick={() => setConfirm('delete')} />
                      </>
                    )}
                    {user.statusAkun === 'DITOLAK' && (
                      <ActionBtn label="Hapus User" bg="#c0341b" bgHover="#a82c17" onClick={() => setConfirm('delete')} />
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!confirm}
        onOpenChange={() => setConfirm(null)}
        title={meta.title}
        description={
          confirm === 'delete'
            ? `Akun "${user?.nama}" akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.`
            : confirm === 'deactivate'
              ? `Akun "${user?.nama}" akan dinonaktifkan.`
              : `Akun "${user?.nama}" akan ${confirm === 'verify' ? 'diaktifkan' : 'ditolak'}.`
        }
        confirmText={meta.btn}
        variant={meta.variant}
        onConfirm={handleConfirm}
        loading={isPending}
      />
    </>
  )
}
