import { useState } from 'react'
import { Mail, Lock, Eye, EyeOff, User } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { authApi } from '@/api/endpoints/auth'

const DIVISI_OPTIONS = ['HR', 'Finance', 'GA', 'IT', 'Marketing', 'Accounting', 'Legal', 'Lainnya']
const EASE = 'cubic-bezier(.65,0,.35,1)'

const baseInput = {
  width: '100%', height: 42, boxSizing: 'border-box',
  padding: '0 14px 0 40px',
  border: '1px solid #e4e8ee', borderRadius: 9,
  background: '#fff', color: '#0e1726', fontSize: 13.5,
  fontFamily: 'inherit', outline: 'none',
  transition: 'border-color .14s, box-shadow .14s',
}

function onfocus(e) { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3px rgba(37,99,235,.13)' }
function onblur(e)  { e.target.style.borderColor = '#e4e8ee'; e.target.style.boxShadow = 'none' }

function InputWrap({ icon, children }) {
  return (
    <div style={{ position: 'relative' }}>
      <span style={{
        position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
        color: '#a0aec0', pointerEvents: 'none', display: 'flex', alignItems: 'center',
      }}>
        {icon}
      </span>
      {children}
    </div>
  )
}

function EyeBtn({ show, onToggle }) {
  return (
    <button type="button" onClick={onToggle} style={{
      position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
      width: 30, height: 30, borderRadius: 7, border: 0,
      background: 'transparent', color: '#98a2b3',
      display: 'grid', placeItems: 'center', cursor: 'pointer',
    }}
      onMouseEnter={e => { e.currentTarget.style.background = '#f7f9fb'; e.currentTarget.style.color = '#3c4658' }}
      onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#98a2b3' }}
    >
      {show ? <EyeOff size={14} /> : <Eye size={14} />}
    </button>
  )
}

function FieldErr({ msg }) {
  if (!msg) return null
  return <p style={{ margin: '3px 0 0', fontSize: 12, color: '#c0341b' }}>{msg}</p>
}

function PrimaryBtn({ loading, label, loadingLabel }) {
  return (
    <button type="submit" disabled={loading} style={{
      width: '100%', height: 48, borderRadius: 12, border: 'none',
      background: loading ? '#98a2b3' : '#2563eb', color: '#fff',
      fontSize: 13.5, fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer',
      transition: 'background .15s', fontFamily: 'inherit',
    }}
      onMouseEnter={e => !loading && (e.currentTarget.style.background = '#1d4fd7')}
      onMouseLeave={e => !loading && (e.currentTarget.style.background = '#2563eb')}
    >
      {loading ? loadingLabel : label}
    </button>
  )
}

export default function AuthPage({ initialMode = 'login' }) {
  const { login } = useAuth()
  const navigate  = useNavigate()
  const [mode, setMode] = useState(initialMode)
  const isReg = mode === 'register'

  // ── Login state ──────────────────────────────────────
  const [lf, setLf]           = useState({ email: '', password: '' })
  const [lErr, setLErr]       = useState('')
  const [lLoading, setLLoad]  = useState(false)
  const [lShowPw, setLShowPw] = useState(false)
  const [remember, setRemember] = useState(false)
  const setL = f => e => setLf(p => ({ ...p, [f]: e.target.value }))

  async function handleLogin(e) {
    e.preventDefault()
    setLErr('')
    setLLoad(true)
    try {
      await login(lf.email, lf.password)
    } catch (err) {
      const code = err.response?.data?.error?.code
      if (code === 'ACCOUNT_NOT_ACTIVE') { navigate('/akun-menunggu'); return }
      if (code === 'ACCOUNT_REJECTED')   { navigate('/akun-ditolak');  return }
      setLErr(err.response?.data?.error?.message || 'Login gagal. Periksa email dan password.')
    } finally {
      setLLoad(false)
    }
  }

  // ── Register state ────────────────────────────────────
  const [rf, setRf]             = useState({ nama: '', email: '', password: '', divisi: '' })
  const [rRole, setRRole]       = useState('Staff')
  const [rFErr, setRFErr]       = useState({})
  const [rErr, setRErr]         = useState('')
  const [rLoading, setRLoad]    = useState(false)
  const [rShowPw, setRShowPw]   = useState(false)
  const setR = f => e => setRf(p => ({ ...p, [f]: e.target.value }))

  async function handleRegister(e) {
    e.preventDefault()
    setRFErr({})
    setRErr('')
    setRLoad(true)
    try {
      await authApi.register(rf) // backend always creates STAFF; role UI is visual only
      navigate('/akun-menunggu')
    } catch (err) {
      const apiError = err.response?.data?.error
      if (apiError?.details?.length) {
        const mapped = {}
        apiError.details.forEach(d => { mapped[d.path] = d.message })
        setRFErr(mapped)
      } else {
        setRErr(apiError?.message || 'Registrasi gagal. Coba lagi.')
      }
    } finally {
      setRLoad(false)
    }
  }

  const tf = `transform .65s ${EASE}`

  return (
    <div style={{
      minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 28,
      background:
        `radial-gradient(760px 520px at 12% 0%, rgba(37,99,235,.07), transparent 60%),
         radial-gradient(760px 560px at 100% 100%, rgba(79,125,243,.05), transparent 55%),
         #ffffff`,
    }}>
      <div style={{
        position: 'relative', width: 920, maxWidth: '100%', minHeight: 600,
        background: '#fff', borderRadius: 24, overflow: 'hidden',
        boxShadow: '0 40px 90px -30px rgba(14,23,38,.40), 0 8px 24px rgba(14,23,38,.08)',
      }}>

        {/* ── LOGIN form ─────────────────────────────────────── */}
        <div style={{
          position: 'absolute', top: 0, left: 0, width: '50%', height: '100%',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '0 56px', boxSizing: 'border-box',
          transform: isReg ? 'translateX(100%)' : 'translateX(0)',
          opacity: isReg ? 0 : 1,
          zIndex: isReg ? 1 : 2,
          transition: `${tf}, opacity .55s ease`,
        }}>
          <form onSubmit={handleLogin} style={{ width: '100%', maxWidth: 330 }}>
            <h1 style={{ fontSize: 25, fontWeight: 800, letterSpacing: '-.02em', margin: '0 0 4px', color: '#0e1726' }}>
              Masuk
            </h1>
            <p style={{ color: '#6b7689', fontSize: 13.5, margin: '0 0 24px' }}>Gunakan akun GATK Anda.</p>

            {lErr && (
              <div style={{ marginBottom: 16, padding: '10px 14px', borderRadius: 9, background: '#fce4df', border: '1px solid #f4c2b8', color: '#c0341b', fontSize: 13.5 }}>
                {lErr}
              </div>
            )}

            <div style={{ marginBottom: 14 }}>
              <InputWrap icon={<Mail size={15} />}>
                <input type="email" placeholder="Email" required autoComplete="email"
                  value={lf.email} onChange={setL('email')}
                  style={baseInput} onFocus={onfocus} onBlur={onblur} />
              </InputWrap>
            </div>

            <div style={{ marginBottom: 14 }}>
              <InputWrap icon={<Lock size={15} />}>
                <input type={lShowPw ? 'text' : 'password'} placeholder="Password" required
                  value={lf.password} onChange={setL('password')}
                  style={{ ...baseInput, paddingRight: 42 }} onFocus={onfocus} onBlur={onblur} />
                <EyeBtn show={lShowPw} onToggle={() => setLShowPw(v => !v)} />
              </InputWrap>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', margin: '4px 0 18px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5, color: '#6b7689', cursor: 'pointer' }}>
                <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)}
                  style={{ width: 15, height: 15, accentColor: '#2563eb' }} />
                Ingat saya
              </label>
            </div>

            <PrimaryBtn loading={lLoading} label="Masuk" loadingLabel="Memproses…" />
          </form>
        </div>

        {/* ── REGISTER form ──────────────────────────────────── */}
        <div style={{
          position: 'absolute', top: 0, left: 0, width: '50%', height: '100%',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '0 56px', boxSizing: 'border-box',
          transform: isReg ? 'translateX(100%)' : 'translateX(0)',
          opacity: isReg ? 1 : 0,
          zIndex: isReg ? 5 : 1,
          transition: `${tf}, opacity .55s ease`,
        }}>
          <form onSubmit={handleRegister} style={{ width: '100%', maxWidth: 330 }}>
            <h1 style={{ fontSize: 25, fontWeight: 800, letterSpacing: '-.02em', margin: '0 0 4px', color: '#0e1726' }}>
              Daftar Akun
            </h1>
            <p style={{ color: '#6b7689', fontSize: 13.5, margin: '0 0 20px' }}>Buat akun baru untuk mengakses sistem.</p>

            {rErr && (
              <div style={{ marginBottom: 14, padding: '10px 14px', borderRadius: 9, background: '#fce4df', border: '1px solid #f4c2b8', color: '#c0341b', fontSize: 13.5 }}>
                {rErr}
              </div>
            )}

            <div style={{ marginBottom: 14 }}>
              <InputWrap icon={<User size={15} />}>
                <input type="text" placeholder="Nama lengkap" required
                  value={rf.nama} onChange={setR('nama')}
                  style={baseInput} onFocus={onfocus} onBlur={onblur} />
              </InputWrap>
              <FieldErr msg={rFErr.nama} />
            </div>

            <div style={{ marginBottom: 14 }}>
              <InputWrap icon={<Mail size={15} />}>
                <input type="email" placeholder="Email" required autoComplete="email"
                  value={rf.email} onChange={setR('email')}
                  style={baseInput} onFocus={onfocus} onBlur={onblur} />
              </InputWrap>
              <FieldErr msg={rFErr.email} />
            </div>

            <div style={{ marginBottom: 14 }}>
              <InputWrap icon={<Lock size={15} />}>
                <input type={rShowPw ? 'text' : 'password'} placeholder="Password (min. 8 karakter)" required
                  value={rf.password} onChange={setR('password')}
                  style={{ ...baseInput, paddingRight: 42 }} onFocus={onfocus} onBlur={onblur} />
                <EyeBtn show={rShowPw} onToggle={() => setRShowPw(v => !v)} />
              </InputWrap>
              <FieldErr msg={rFErr.password} />
            </div>

            {/* Role selector */}
            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 12, fontWeight: 600, color: '#3c4658', display: 'block', marginBottom: 6 }}>Role</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }}>
                {['Admin', 'Staff', 'Petugas'].map(r => (
                  <label key={r} style={{ position: 'relative', cursor: 'pointer' }}>
                    <input type="radio" name="regRole" value={r} checked={rRole === r}
                      onChange={() => setRRole(r)}
                      style={{ position: 'absolute', opacity: 0, inset: 0, cursor: 'pointer' }} />
                    <span style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      height: 40, borderRadius: 9, fontSize: 12.5, fontWeight: 600,
                      border: rRole === r ? '1px solid #2563eb' : '1px solid #e4e8ee',
                      background: rRole === r ? '#e7eefe' : '#fff',
                      color: rRole === r ? '#1c46c4' : '#3c4658',
                      boxShadow: rRole === r ? '0 0 0 3px rgba(37,99,235,.12)' : 'none',
                      transition: 'border-color .14s, background .14s, color .14s',
                    }}>
                      {r}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Divisi */}
            <div style={{ marginBottom: 14 }}>
              <select required value={rf.divisi} onChange={setR('divisi')} style={{
                width: '100%', height: 42, boxSizing: 'border-box',
                padding: '0 14px', borderRadius: 9,
                border: '1px solid #e4e8ee', background: '#fff',
                color: rf.divisi ? '#0e1726' : '#a0aec0',
                fontSize: 13.5, fontFamily: 'inherit', outline: 'none',
                transition: 'border-color .14s', cursor: 'pointer',
              }} onFocus={onfocus} onBlur={onblur}>
                <option value="">Pilih divisi…</option>
                {DIVISI_OPTIONS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
              <FieldErr msg={rFErr.divisi} />
            </div>

            <PrimaryBtn loading={rLoading} label="Daftar" loadingLabel="Memproses..." />
          </form>
        </div>

        {/* ── OVERLAY (sliding blue panel) ─────────────────── */}
        <div style={{
          position: 'absolute', top: 0, left: '50%', width: '50%', height: '100%',
          overflow: 'hidden', zIndex: 100,
          transform: isReg ? 'translateX(-100%)' : 'translateX(0)',
          transition: tf,
        }}>
          {/* Inner: 200% wide so both panels fit side by side */}
          <div style={{
            position: 'relative', left: '-100%', width: '200%', height: '100%',
            background: 'linear-gradient(135deg, #14306e 0%, #1d4fd7 48%, #3f74f0 100%)',
            transform: isReg ? 'translateX(50%)' : 'translateX(0)',
            transition: tf,
          }}>
            {/* Decorative radial glows */}
            <div style={{
              position: 'absolute', inset: 0, pointerEvents: 'none',
              background: `
                radial-gradient(420px 300px at 80% 12%, rgba(255,255,255,.16), transparent 60%),
                radial-gradient(360px 320px at 8% 100%, rgba(255,255,255,.10), transparent 55%)`,
            }} />

            {/* Left panel — visible when register mode */}
            <div style={{
              position: 'absolute', left: 0, top: 0, width: '50%', height: '100%',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              textAlign: 'center', padding: '0 46px', boxSizing: 'border-box', zIndex: 1,
              transform: isReg ? 'translateX(0)' : 'translateX(-18%)',
              transition: tf,
            }}>
              <h2 style={{ fontSize: 27, fontWeight: 800, letterSpacing: '-.02em', margin: '0 0 14px', color: '#fff' }}>
                Selamat Datang Kembali
              </h2>
              <p style={{ fontSize: 14, lineHeight: 1.6, color: 'rgba(255,255,255,.82)', margin: '0 0 28px', maxWidth: 290 }}>
                Sudah punya akun GATK? Masuk untuk melanjutkan mengelola permintaan ATK Anda.
              </p>
              <GhostBtn onClick={() => setMode('login')}>MASUK</GhostBtn>
            </div>

            {/* Right panel — visible when login mode */}
            <div style={{
              position: 'absolute', right: 0, top: 0, width: '50%', height: '100%',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              textAlign: 'center', padding: '0 46px', boxSizing: 'border-box', zIndex: 1,
              transform: isReg ? 'translateX(18%)' : 'translateX(0)',
              transition: tf,
            }}>
              <h2 style={{ fontSize: 27, fontWeight: 800, letterSpacing: '-.02em', margin: '0 0 14px', color: '#fff' }}>
                Halo!
              </h2>
              <p style={{ fontSize: 14, lineHeight: 1.6, color: 'rgba(255,255,255,.82)', margin: '0 0 28px', maxWidth: 290 }}>
                Belum punya akun? Daftar sekarang &amp; mulai kelola permintaan ATK anda.
              </p>
              <GhostBtn onClick={() => setMode('register')}>DAFTAR</GhostBtn>
            </div>
          </div>

          {/* GATK logo — always at top center, WHITE */}
          <div style={{
            position: 'absolute', top: 34, left: 0, right: 0, zIndex: 3,
            textAlign: 'center', pointerEvents: 'none',
            fontSize: 17, fontWeight: 800, letterSpacing: '.04em', color: '#fff',
          }}>
            GATK
          </div>
        </div>
      </div>
    </div>
  )
}

function GhostBtn({ onClick, children }) {
  return (
    <button type="button" onClick={onClick} style={{
      background: 'transparent', color: '#fff',
      border: '1.5px solid rgba(255,255,255,.7)',
      height: 46, padding: '0 40px', borderRadius: 999,
      fontSize: 13, fontWeight: 700, letterSpacing: '.06em',
      cursor: 'pointer', fontFamily: 'inherit',
      transition: 'background .15s, border-color .15s',
    }}
      onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,.14)'; e.currentTarget.style.borderColor = '#fff' }}
      onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'rgba(255,255,255,.7)' }}
    >
      {children}
    </button>
  )
}

