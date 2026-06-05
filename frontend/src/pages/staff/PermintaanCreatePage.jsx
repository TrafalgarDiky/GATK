import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ShoppingCart, Package, Check, Trash2, Image } from 'lucide-react'
import toast from 'react-hot-toast'
import { PageHeader } from '@/components/shared/PageHeader'
import { useCart } from '@/contexts/CartContext'
import { useAuth } from '@/hooks/useAuth'
import { useCreatePermintaan } from '@/hooks/usePermintaan'

const API_ORIGIN = (import.meta.env.VITE_API_URL ?? '').replace(/\/api\/v1\/?$/, '')
function getImgUrl(gambarUrl) {
  if (!gambarUrl) return null
  return `${API_ORIGIN}/uploads/${gambarUrl}`
}

// ── Item thumbnail ────────────────────────────────────────────
function ItemThumb({ gambarUrl, namaBarang }) {
  const [err, setErr] = useState(false)
  const src = getImgUrl(gambarUrl)
  return (
    <div style={{
      width: '46px', height: '46px', borderRadius: '10px', flexShrink: 0,
      background: '#f7f9fb', border: '1px solid #eef1f5', overflow: 'hidden',
      display: 'grid', placeItems: 'center',
    }}>
      {src && !err ? (
        <img src={src} alt={namaBarang} onError={() => setErr(true)}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : (
        <Image size={18} style={{ color: '#b0bac8' }} />
      )}
    </div>
  )
}

// ── Item Row ──────────────────────────────────────────────────
function CartItemRow({ item, onChangeQty, onRemove }) {
  const qtyErr = item.jumlahDiminta > item.stok ? `Maks ${item.stok}` : null

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: '14px',
      padding: '14px 20px',
    }}>
      <ItemThumb gambarUrl={item.gambarUrl} namaBarang={item.namaBarang} />

      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ margin: 0, fontWeight: 700, fontSize: '14px', color: '#0e1726', lineHeight: 1.3 }}>
          {item.namaBarang}
        </p>
        <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#6b7689' }}>
          <span style={{
            fontFamily: "'JetBrains Mono', monospace", fontWeight: 600, fontSize: '11px',
            color: '#1c46c4',
          }}>
            {item.kodeBarang}
          </span>
          {' · '}Stok {item.stok} {item.satuan}
        </p>
        {qtyErr && (
          <p style={{ margin: '4px 0 0', fontSize: '11.5px', color: '#c0341b' }}>{qtyErr}</p>
        )}
      </div>

      {/* Stepper */}
      <div style={{
        display: 'inline-flex', alignItems: 'center',
        border: '1px solid #e4e8ee', borderRadius: '9px', overflow: 'hidden',
        background: '#fff', flexShrink: 0,
      }}>
        <button
          type="button"
          onClick={() => onChangeQty(item.barangId, item.jumlahDiminta - 1)}
          disabled={item.jumlahDiminta <= 1}
          style={{
            width: '32px', height: '32px', border: 'none', background: 'transparent',
            cursor: item.jumlahDiminta <= 1 ? 'not-allowed' : 'pointer',
            fontSize: '16px', fontWeight: 500, color: item.jumlahDiminta <= 1 ? '#c8d0db' : '#3c4658',
            display: 'grid', placeItems: 'center', fontFamily: 'inherit',
            transition: 'background .12s',
          }}
          onMouseEnter={e => { if (item.jumlahDiminta > 1) e.currentTarget.style.background = '#f7f9fb' }}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
        >
          −
        </button>
        <span style={{
          minWidth: '36px', textAlign: 'center',
          fontSize: '13.5px', fontWeight: 700, color: '#0e1726',
          fontFamily: "'JetBrains Mono', monospace",
          borderLeft: '1px solid #e4e8ee', borderRight: '1px solid #e4e8ee',
          padding: '0 6px', lineHeight: '32px',
        }}>
          {item.jumlahDiminta}
        </span>
        <button
          type="button"
          onClick={() => onChangeQty(item.barangId, item.jumlahDiminta + 1)}
          disabled={item.jumlahDiminta >= item.stok}
          style={{
            width: '32px', height: '32px', border: 'none', background: 'transparent',
            cursor: item.jumlahDiminta >= item.stok ? 'not-allowed' : 'pointer',
            fontSize: '16px', fontWeight: 500, color: item.jumlahDiminta >= item.stok ? '#c8d0db' : '#3c4658',
            display: 'grid', placeItems: 'center', fontFamily: 'inherit',
            transition: 'background .12s',
          }}
          onMouseEnter={e => { if (item.jumlahDiminta < item.stok) e.currentTarget.style.background = '#f7f9fb' }}
          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
        >
          +
        </button>
      </div>

      {/* Delete */}
      <button
        type="button"
        onClick={() => onRemove(item.barangId)}
        style={{
          width: '32px', height: '32px', borderRadius: '8px', border: '1px solid #e4e8ee',
          background: '#fff', display: 'grid', placeItems: 'center',
          color: '#6b7689', cursor: 'pointer', flexShrink: 0,
          transition: 'background .12s, color .12s, border-color .12s',
        }}
        onMouseEnter={e => { e.currentTarget.style.background = '#fce4df'; e.currentTarget.style.borderColor = '#f4c2b8'; e.currentTarget.style.color = '#c0341b' }}
        onMouseLeave={e => { e.currentTarget.style.background = '#fff'; e.currentTarget.style.borderColor = '#e4e8ee'; e.currentTarget.style.color = '#6b7689' }}
      >
        <Trash2 size={14} />
      </button>
    </div>
  )
}

// ── Page ─────────────────────────────────────────────────────
export default function PermintaanCreatePage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const cartCtx = useCart()
  const { mutate: doCreate, isPending } = useCreatePermintaan()

  const cart = cartCtx?.cart ?? []
  const { removeFromCart, changeQty, clearCart } = cartCtx ?? {}

  const totalUnit = cart.reduce((s, c) => s + c.jumlahDiminta, 0)
  const hasError = cart.some(c => c.jumlahDiminta > c.stok || c.jumlahDiminta < 1)

  function handleSubmit() {
    if (cart.length === 0) { toast.error('Keranjang kosong'); return }
    if (hasError) { toast.error('Periksa kembali jumlah barang'); return }
    doCreate(
      { items: cart.map(({ barangId, jumlahDiminta }) => ({ barangId, jumlahDiminta })) },
      {
        onSuccess: () => {
          toast.success('Permintaan berhasil diajukan!')
          clearCart?.()
          navigate('/staff/permintaan')
        },
        onError: (err) => {
          toast.error(err.response?.data?.error?.message ?? 'Terjadi kesalahan')
        },
      }
    )
  }

  // ── Empty state ─────────────────────────────────────────────
  if (cart.length === 0) {
    return (
      <>
        <PageHeader title="Permintaan" subtitle="Ajukan permintaan barang ATK" />
        <div style={{
          background: '#fff', border: '1px solid #e4e8ee', borderRadius: '13px',
          boxShadow: '0 1px 2px rgba(14,23,38,.05)',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          padding: '80px 24px', textAlign: 'center',
        }}>
          <div style={{
            width: '56px', height: '56px', borderRadius: '14px',
            background: '#e7eefe', display: 'grid', placeItems: 'center', marginBottom: '16px',
          }}>
            <ShoppingCart size={26} style={{ color: '#2563eb' }} />
          </div>
          <h3 style={{ margin: '0 0 8px', fontSize: '17px', fontWeight: 800, color: '#0e1726', letterSpacing: '-.01em' }}>
            Keranjang kosong
          </h3>
          <p style={{ margin: '0 0 24px', fontSize: '13.5px', color: '#6b7689', maxWidth: '320px' }}>
            Tambahkan barang dari katalog ATK untuk memulai permintaan.
          </p>
          <button
            type="button"
            onClick={() => navigate('/staff/barang')}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '8px',
              height: '42px', padding: '0 20px', borderRadius: '10px', border: 'none',
              background: '#2563eb', color: '#fff',
              fontSize: '13.5px', fontWeight: 600, cursor: 'pointer',
              fontFamily: 'inherit', transition: 'background .15s',
            }}
            onMouseEnter={e => e.currentTarget.style.background = '#1d4fd7'}
            onMouseLeave={e => e.currentTarget.style.background = '#2563eb'}
          >
            <Package size={16} />
            Buka Katalog ATK
          </button>
        </div>
      </>
    )
  }

  // ── Filled state ─────────────────────────────────────────────
  return (
    <>
      <PageHeader
        title="Permintaan"
        subtitle={`${cart.length} barang dipilih · ${totalUnit} unit`}
      />

      <div style={{
        display: 'grid', gridTemplateColumns: '1fr 320px',
        gap: '20px', alignItems: 'start',
      }}
        className="permintaan-grid"
      >
        {/* Left: item list card */}
        <div style={{
          background: '#fff', border: '1px solid #e4e8ee', borderRadius: '13px',
          boxShadow: '0 1px 2px rgba(14,23,38,.05), 0 1px 3px rgba(14,23,38,.04)',
          overflow: 'hidden',
        }}>
          <div style={{ padding: '18px 20px', borderBottom: '1px solid #eef1f5' }}>
            <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, color: '#0e1726', letterSpacing: '-.01em' }}>
              Daftar Barang Diminta
            </h3>
            <p style={{ margin: '3px 0 0', fontSize: '12.5px', color: '#6b7689' }}>
              Atur jumlah atau hapus barang
            </p>
          </div>

          {cart.map((item, i) => (
            <div key={item.barangId}>
              <CartItemRow
                item={item}
                onChangeQty={changeQty}
                onRemove={removeFromCart}
              />
              {i < cart.length - 1 && (
                <div style={{ height: '1px', background: '#eef1f5', margin: '0 20px' }} />
              )}
            </div>
          ))}
        </div>

        {/* Right: summary */}
        <div style={{
          background: '#fff', border: '1px solid #e4e8ee', borderRadius: '13px',
          boxShadow: '0 1px 2px rgba(14,23,38,.05), 0 1px 3px rgba(14,23,38,.04)',
          position: 'sticky', top: '80px',
        }}>
          <div style={{ padding: '18px 22px', borderBottom: '1px solid #eef1f5' }}>
            <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, color: '#0e1726', letterSpacing: '-.01em' }}>
              Ringkasan
            </h3>
          </div>

          <div style={{ padding: '18px 22px' }}>
            {/* Stats */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '11px', marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '13px', color: '#6b7689' }}>Jenis barang</span>
                <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: '14px', color: '#0e1726' }}>
                  {cart.length}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '13px', color: '#6b7689' }}>Total unit</span>
                <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: '14px', color: '#0e1726' }}>
                  {totalUnit}
                </span>
              </div>
              <div style={{ height: '1px', background: '#eef1f5' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '13px', color: '#6b7689' }}>Pemohon</span>
                <span style={{ fontWeight: 600, fontSize: '13px', color: '#0e1726' }}>
                  {user?.nama ?? '—'}
                </span>
              </div>
              {user?.divisi && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '13px', color: '#6b7689' }}>Divisi</span>
                  <span style={{ fontWeight: 600, fontSize: '13px', color: '#0e1726' }}>{user.divisi}</span>
                </div>
              )}
            </div>

            {/* Permintaan total row */}
            <div style={{
              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              padding: '12px 14px', borderRadius: '10px', background: '#f7f9fb',
              marginBottom: '16px',
            }}>
              <span style={{ fontSize: '14px', fontWeight: 700, color: '#0e1726' }}>Permintaan</span>
              <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: '14px', color: '#0e1726' }}>
                {cart.length} item
              </span>
            </div>

            {/* Submit button */}
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isPending || hasError}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                width: '100%', height: '44px', borderRadius: '10px', border: 'none',
                background: isPending || hasError ? '#98a2b3' : '#2563eb',
                color: '#fff', fontSize: '13.5px', fontWeight: 600,
                cursor: isPending || hasError ? 'not-allowed' : 'pointer',
                transition: 'background .15s', fontFamily: 'inherit',
              }}
              onMouseEnter={e => { if (!isPending && !hasError) e.currentTarget.style.background = '#1d4fd7' }}
              onMouseLeave={e => { if (!isPending && !hasError) e.currentTarget.style.background = '#2563eb' }}
            >
              {!isPending && <Check size={16} />}
              {isPending ? 'Mengajukan…' : 'Ajukan Permintaan'}
            </button>

            {/* Add more */}
            <button
              type="button"
              onClick={() => navigate('/staff/barang')}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                width: '100%', height: '38px', marginTop: '10px', borderRadius: '10px',
                border: 'none', background: 'transparent',
                color: '#6b7689', fontSize: '13px', fontWeight: 500,
                cursor: 'pointer', transition: 'color .14s', fontFamily: 'inherit',
              }}
              onMouseEnter={e => e.currentTarget.style.color = '#0e1726'}
              onMouseLeave={e => e.currentTarget.style.color = '#6b7689'}
            >
              Tambah barang lagi
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
