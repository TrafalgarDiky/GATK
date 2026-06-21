import { useState, useRef, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Image, Search, ShoppingCart, ChevronDown, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { PageHeader } from '@/components/shared/PageHeader'
import { Stepper } from '@/components/shared/GatkUI'
import { useBarangList } from '@/hooks/useBarang'
import { useCart } from '@/contexts/CartContext'

const API_ORIGIN = (import.meta.env.VITE_API_URL ?? '').replace(/\/api\/v1\/?$/, '')
function getImgUrl(gambarUrl) {
  if (!gambarUrl) return null
  return `${API_ORIGIN}/uploads/${gambarUrl}`
}

// ── Image placeholder area ────────────────────────────────────
function CardImg({ kode, kategori, gambarUrl }) {
  const [imgError, setImgError] = useState(false)
  const src = getImgUrl(gambarUrl)
  const showImg = src && !imgError

  return (
    <div style={{
      position: 'relative', width: '100%', height: '172px',
      backgroundColor: '#f7f9fb', borderBottom: '1px solid #eef1f5',
      overflow: 'hidden',
    }}>
      {showImg ? (
        <img
          src={src}
          alt={kode}
          onError={() => setImgError(true)}
          style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '10px' }}
        />
      ) : (
        <div style={{
          width: '100%', height: '100%',
          backgroundImage: 'repeating-linear-gradient(135deg, rgba(37,99,235,.06) 0 9px, transparent 9px 20px)',
          display: 'grid', placeItems: 'center', gap: '7px', color: '#b0bac8',
        }}>
          <Image size={28} style={{ opacity: 0.7 }} />
          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '11px', letterSpacing: '.04em' }}>
            {kode}
          </span>
        </div>
      )}

      {/* Category badge overlay */}
      {kategori && (
        <span style={{
          position: 'absolute', top: '10px', left: '10px',
          background: 'rgba(255,255,255,.9)', backdropFilter: 'blur(4px)',
          border: '1px solid #e4e8ee', borderRadius: '999px',
          padding: '3px 9px', fontSize: '11px', fontWeight: 600, color: '#3c4658',
        }}>
          {kategori}
        </span>
      )}
    </div>
  )
}

// ── Barang Card ───────────────────────────────────────────────
function BarangCard({ barang, onOpen }) {
  const hasStock = barang.stok > 0
  return (
    <div
      onClick={() => hasStock && onOpen(barang)}
      style={{
        background: '#fff', border: '1px solid #e4e8ee', borderRadius: '13px',
        boxShadow: '0 1px 2px rgba(14,23,38,.05), 0 1px 3px rgba(14,23,38,.04)',
        overflow: 'hidden', cursor: hasStock ? 'pointer' : 'default',
        transition: 'box-shadow .16s, transform .16s, border-color .16s',
        display: 'flex', flexDirection: 'column',
      }}
      onMouseEnter={e => {
        if (hasStock) {
          e.currentTarget.style.boxShadow = '0 6px 20px -6px rgba(14,23,38,.16), 0 2px 6px rgba(14,23,38,.05)'
          e.currentTarget.style.transform = 'translateY(-2px)'
          e.currentTarget.style.borderColor = '#d6dce5'
        }
      }}
      onMouseLeave={e => {
        e.currentTarget.style.boxShadow = '0 1px 2px rgba(14,23,38,.05)'
        e.currentTarget.style.transform = 'translateY(0)'
        e.currentTarget.style.borderColor = '#e4e8ee'
      }}
    >
      <CardImg kode={barang.kodeBarang} kategori={barang.kategori} gambarUrl={barang.gambarUrl} />

      <div style={{ padding: '14px 15px 15px', display: 'flex', flexDirection: 'column', gap: '4px', flex: 1 }}>
        <p style={{
          margin: '0 0 4px', fontWeight: 700, fontSize: '14.5px',
          letterSpacing: '-.01em', color: '#0e1726', lineHeight: 1.3,
        }}>
          {barang.namaBarang}
        </p>

        <p style={{ margin: '0 0 11px', fontSize: '13px', color: '#6b7689' }}>
          Stok{' '}
          <span style={{ fontWeight: 600, color: hasStock ? '#15803d' : '#c0341b' }}>
            {barang.stok}
          </span>
          {' '}{barang.satuan}
        </p>

        <button
          type="button"
          disabled={!hasStock}
          onClick={e => { e.stopPropagation(); if (hasStock) onOpen(barang) }}
          style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '7px',
            height: '38px', width: '100%', borderRadius: '10px', border: 'none',
            fontSize: '13.5px', fontWeight: 600,
            cursor: !hasStock ? 'not-allowed' : 'pointer',
            transition: 'background .15s', fontFamily: 'inherit',
            background: !hasStock ? '#eef1f5' : '#2563eb',
            color: !hasStock ? '#98a2b3' : '#fff',
            opacity: !hasStock ? 0.6 : 1, marginTop: 'auto',
          }}
          onMouseEnter={e => { if (hasStock) e.currentTarget.style.background = '#1d4fd7' }}
          onMouseLeave={e => { if (hasStock) e.currentTarget.style.background = '#2563eb' }}
        >
          {hasStock && <ShoppingCart size={15} />}
          {hasStock ? 'Minta Barang' : 'Stok Habis'}
        </button>
      </div>
    </div>
  )
}

// ── Detail Modal ──────────────────────────────────────────────
function BarangDetailModal({ barang, inCart, qty, onQtyChange, onAddToCart, onClose }) {
  const [imgError, setImgError] = useState(false)
  const src = getImgUrl(barang.gambarUrl)
  const showImg = src && !imgError

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(14,23,38,.45)', backdropFilter: 'blur(2px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '24px',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: '#fff', borderRadius: '16px', width: '100%', maxWidth: '480px',
          boxShadow: '0 20px 60px rgba(14,23,38,.18)', overflow: 'hidden',
        }}
      >
        {/* Image section */}
        <div style={{
          width: '100%', height: '320px', position: 'relative',
          background: '#f0f2f5', flexShrink: 0,
        }}>
          {showImg ? (
            <img
              src={src}
              alt={barang.namaBarang}
              onError={() => setImgError(true)}
              style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '12px' }}
            />
          ) : (
            <div style={{
              width: '100%', height: '100%',
              backgroundImage: 'repeating-linear-gradient(135deg, rgba(37,99,235,.06) 0 9px, transparent 9px 20px)',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              gap: '8px', color: '#b0bac8',
            }}>
              <Image size={36} />
              <span style={{ fontSize: '12px', fontFamily: "'JetBrains Mono', monospace", letterSpacing: '.04em' }}>
                {barang.kodeBarang}
              </span>
            </div>
          )}

          {/* Category badge */}
          {barang.kategori && (
            <span style={{
              position: 'absolute', top: '12px', left: '12px',
              background: 'rgba(255,255,255,.92)', backdropFilter: 'blur(4px)',
              border: '1px solid #e4e8ee', borderRadius: '999px',
              padding: '4px 10px', fontSize: '11px', fontWeight: 600, color: '#3c4658',
            }}>
              {barang.kategori}
            </span>
          )}

          {/* Close button */}
          <button
            onClick={onClose}
            style={{
              position: 'absolute', top: '12px', right: '12px',
              width: '30px', height: '30px', borderRadius: '8px',
              border: '1px solid rgba(228,232,238,.8)',
              background: 'rgba(255,255,255,.9)', backdropFilter: 'blur(4px)',
              cursor: 'pointer', display: 'grid', placeItems: 'center',
              color: '#6b7689',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = '#fff'; e.currentTarget.style.color = '#0e1726' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,.9)'; e.currentTarget.style.color = '#6b7689' }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: '20px 24px 24px' }}>
          {/* Name + stock row */}
          <div style={{ marginBottom: '14px' }}>
            <h2 style={{
              margin: '0 0 6px', fontSize: '18px', fontWeight: 800,
              letterSpacing: '-.01em', color: '#0e1726', lineHeight: 1.25,
            }}>
              {barang.namaBarang}
            </h2>
            <p style={{ margin: 0, fontSize: '13.5px', color: '#6b7689' }}>
              Stok tersedia:{' '}
              <span style={{ fontWeight: 700, color: barang.stok > 0 ? '#15803d' : '#c0341b' }}>
                {barang.stok} {barang.satuan}
              </span>
            </p>
          </div>

          {/* Deskripsi */}
          <div style={{
            background: '#f7f9fb', borderRadius: '10px', padding: '14px 16px',
            marginBottom: '16px', minHeight: '80px',
          }}>
            <p style={{ margin: '0 0 8px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: '#98a2b3' }}>
              Deskripsi
            </p>
            {barang.deskripsi ? (
              <p style={{ margin: 0, fontSize: '14px', color: '#3c4658', lineHeight: 1.65, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                {barang.deskripsi}
              </p>
            ) : (
              <p style={{ margin: 0, fontSize: '13px', color: '#b0bac8', fontStyle: 'italic' }}>
                Tidak ada deskripsi
              </p>
            )}
          </div>

          {/* Jumlah diminta */}
          <div style={{
            background: '#f7f9fb', borderRadius: '10px', padding: '14px 16px',
            marginBottom: '20px',
          }}>
            <p style={{ margin: '0 0 12px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: '#6b7689' }}>
              Jumlah Diminta
            </p>
            <Stepper value={qty} min={1} max={barang.stok} onChange={onQtyChange} />
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                flex: 1, height: '42px', borderRadius: '10px',
                border: '1px solid #e4e8ee', background: '#fff',
                fontSize: '13.5px', fontWeight: 600, color: '#3c4658',
                cursor: 'pointer', transition: 'background .14s', fontFamily: 'inherit',
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#f7f9fb'}
              onMouseLeave={e => e.currentTarget.style.background = '#fff'}
            >
              Batal
            </button>
            <button
              type="button"
              onClick={onAddToCart}
              disabled={inCart}
              style={{
                flex: 2, height: '42px', borderRadius: '10px', border: 'none',
                background: inCart ? '#dcf3e3' : '#2563eb',
                color: inCart ? '#15803d' : '#fff',
                fontSize: '13.5px', fontWeight: 600,
                cursor: inCart ? 'not-allowed' : 'pointer',
                transition: 'background .15s', fontFamily: 'inherit',
                display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '7px',
              }}
              onMouseEnter={e => { if (!inCart) e.currentTarget.style.background = '#1d4fd7' }}
              onMouseLeave={e => { if (!inCart) e.currentTarget.style.background = '#2563eb' }}
            >
              {!inCart && <ShoppingCart size={15} />}
              {inCart ? 'Sudah di keranjang' : 'Masukkan Keranjang'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Page ──────────────────────────────────────────────────────
export default function BarangListPage() {
  const [sp, setSp] = useSearchParams()
  const searchFromUrl = sp.get('search') || ''
  const [searchInput, setSearchInput] = useState(searchFromUrl)
  const [selectedKategori, setSelectedKategori] = useState('Semua')
  const debounceRef = useRef(null)

  const [dialogBarang, setDialogBarang] = useState(null)
  const [dialogQty, setDialogQty] = useState(1)

  const cart = useCart()
  const cartIds = cart ? new Set(cart.cart.map(c => c.barangId)) : new Set()

  const { data, isLoading } = useBarangList({
    limit: 100,
    ...(searchFromUrl && { search: searchFromUrl }),
  })
  const allList = data?.data ?? []

  const kategoriOptions = useMemo(() => {
    const unique = [...new Set(allList.map(b => b.kategori).filter(Boolean))]
    return unique.sort()
  }, [allList])

  const list = useMemo(() => {
    if (selectedKategori === 'Semua') return allList
    return allList.filter(b => b.kategori === selectedKategori)
  }, [allList, selectedKategori])

  function handleSearch(val) {
    setSearchInput(val)
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      setSp(prev => {
        const n = new URLSearchParams(prev)
        val.trim() ? n.set('search', val.trim()) : n.delete('search')
        return n
      })
    }, 400)
  }

  function openDialog(barang) {
    setDialogBarang(barang)
    setDialogQty(1)
  }

  function handleAddToCart() {
    if (!dialogBarang || !cart) return
    cart.addToCart({ ...dialogBarang, id: dialogBarang.id })
    cart.changeQty(dialogBarang.id, dialogQty)
    toast.success(`${dialogBarang.namaBarang} ditambahkan ke keranjang`)
    setDialogBarang(null)
  }

  return (
    <>
      <PageHeader title="Katalog ATK" subtitle="Pilih barang, atur jumlah, lalu masukkan ke permintaan" />

      {/* Search + Category toolbar */}
      <div style={{ marginBottom: '20px', display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
        {/* Search */}
        <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: '420px' }}>
          <Search size={17} style={{
            position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)',
            color: '#98a2b3', pointerEvents: 'none',
          }} />
          <input
            value={searchInput}
            onChange={e => handleSearch(e.target.value)}
            placeholder="Cari kode atau nama barang..."
            style={{
              height: '42px', padding: '0 13px 0 39px', borderRadius: '10px',
              border: '1px solid #e4e8ee', background: '#fff', color: '#0e1726',
              fontSize: '13.5px', width: '100%', outline: 'none',
              transition: 'border-color .14s, box-shadow .14s', fontFamily: 'inherit',
            }}
            onFocus={e => { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3.5px rgba(37,99,235,.14)' }}
            onBlur={e => { e.target.style.borderColor = '#e4e8ee'; e.target.style.boxShadow = 'none' }}
          />
        </div>

        {/* Category select */}
        <div style={{ position: 'relative', flexShrink: 0 }}>
          <select
            value={selectedKategori}
            onChange={e => setSelectedKategori(e.target.value)}
            style={{
              height: '42px', padding: '0 36px 0 14px', borderRadius: '10px',
              border: '1px solid #e4e8ee', background: '#fff', color: '#0e1726',
              fontSize: '13.5px', outline: 'none', cursor: 'pointer',
              appearance: 'none', fontFamily: 'inherit', minWidth: '160px',
              transition: 'border-color .14s, box-shadow .14s',
            }}
            onFocus={e => { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3.5px rgba(37,99,235,.14)' }}
            onBlur={e => { e.target.style.borderColor = '#e4e8ee'; e.target.style.boxShadow = 'none' }}
          >
            <option value="Semua">Semua Kategori</option>
            {kategoriOptions.map(k => (
              <option key={k} value={k}>{k}</option>
            ))}
          </select>
          <ChevronDown size={15} style={{
            position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
            color: '#6b7689', pointerEvents: 'none',
          }} />
        </div>
      </div>

      {/* Card grid */}
      {isLoading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(228px, 1fr))', gap: '18px' }}>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} style={{
              background: '#f7f9fb', border: '1px solid #e4e8ee', borderRadius: '13px', height: '290px',
            }} />
          ))}
        </div>
      ) : list.length === 0 ? (
        <div style={{
          background: '#fff', border: '1px solid #e4e8ee', borderRadius: '13px',
          boxShadow: '0 1px 2px rgba(14,23,38,.05)', textAlign: 'center', padding: '56px 20px',
        }}>
          <div style={{
            width: '54px', height: '54px', borderRadius: '14px',
            background: '#f7f9fb', border: '1px solid #e4e8ee',
            display: 'grid', placeItems: 'center',
            margin: '0 auto 14px', color: '#98a2b3',
          }}>
            <Image size={24} />
          </div>
          <h4 style={{ margin: '0 0 4px', fontSize: '14.5px', fontWeight: 700, color: '#0e1726' }}>
            {searchFromUrl || selectedKategori !== 'Semua' ? 'Tidak ada hasil' : 'Katalog masih kosong'}
          </h4>
          <p style={{ margin: 0, color: '#6b7689', fontSize: '13px' }}>
            {searchFromUrl
              ? `Tidak ada barang untuk "${searchFromUrl}"`
              : selectedKategori !== 'Semua'
                ? `Tidak ada barang dalam kategori "${selectedKategori}"`
                : 'Belum ada barang terdaftar.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(228px, 1fr))', gap: '18px' }}>
          {list.map(barang => (
            <BarangCard
              key={barang.id}
              barang={barang}
              onOpen={openDialog}
            />
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {dialogBarang && (
        <BarangDetailModal
          barang={dialogBarang}
          inCart={cartIds.has(dialogBarang.id)}
          qty={dialogQty}
          onQtyChange={setDialogQty}
          onAddToCart={handleAddToCart}
          onClose={() => setDialogBarang(null)}
        />
      )}
    </>
  )
}
