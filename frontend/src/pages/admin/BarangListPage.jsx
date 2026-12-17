import { useState, useEffect, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Plus, Pencil, Trash2, Check, ImageIcon, Upload } from 'lucide-react'
import toast from 'react-hot-toast'
import { useQueryClient } from '@tanstack/react-query'

import { PageHeader } from '@/components/shared/PageHeader'
import { DataTable } from '@/components/shared/DataTable'
import { Toolbar, FilterSelect, BtnPrimary, BtnOutline } from '@/components/shared/GatkUI'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import {
  useBarangList, useBarangById,
  useCreateBarang, useUpdateBarang,
  useDeleteBarang, useUploadBarangImage,
} from '@/hooks/useBarang'
import { getImageUrl } from '@/utils/imageUrl'

const LIMIT = 10
const KATEGORI_OPTIONS = ['Alat Tulis', 'Kertas', 'Perkakas', 'Lainnya']
const SATUAN_OPTIONS   = ['pcs', 'rim', 'box', 'pack', 'lusin', 'buah', 'botol']

// ── Shared form styles ────────────────────────────────────────
const inputStyle = {
  height: '42px', padding: '0 13px', borderRadius: '10px',
  border: '1px solid #e4e8ee', background: '#fff', color: '#0e1726',
  fontSize: '13.5px', width: '100%', outline: 'none', boxSizing: 'border-box',
  transition: 'border-color .14s, box-shadow .14s', fontFamily: 'inherit',
}
const roStyle = { ...inputStyle, background: '#f7f9fb', color: '#6b7689', cursor: 'not-allowed' }
const selectStyle = {
  ...inputStyle, padding: '0 36px 0 13px', appearance: 'none', cursor: 'pointer',
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236b7689' stroke-width='2.2' stroke-linecap='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
  backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center',
}
function fi(e) { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3.5px rgba(37,99,235,.14)' }
function bl(e) { e.target.style.borderColor = '#e4e8ee'; e.target.style.boxShadow = 'none' }

function Field({ label, note, hint, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
      <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#3c4658' }}>
        {label}
        {note && <span style={{ marginLeft: '6px', fontSize: '11.5px', color: '#98a2b3', fontWeight: 400 }}>({note})</span>}
      </label>
      {children}
      {hint && <span style={{ fontSize: '11.5px', color: '#6b7689' }}>{hint}</span>}
    </div>
  )
}

// ── Image picker ──────────────────────────────────────────────
function ImagePicker({ preview, currentUrl, onFile, uploading }) {
  const ref = useRef(null)
  const displayUrl = preview ?? currentUrl

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      <div
        onClick={() => !uploading && ref.current?.click()}
        style={{
          width: '100%', aspectRatio: '16/9', borderRadius: '10px',
          border: displayUrl ? '1px solid #e4e8ee' : '2px dashed #e4e8ee',
          background: displayUrl ? 'transparent' : '#f7f9fb',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: uploading ? 'not-allowed' : 'pointer',
          overflow: 'hidden', position: 'relative',
          transition: 'border-color .14s, background .14s',
        }}
        onMouseEnter={e => { if (!uploading) { e.currentTarget.style.borderColor = '#2563eb'; e.currentTarget.style.background = displayUrl ? 'transparent' : '#eef1f5' } }}
        onMouseLeave={e => { e.currentTarget.style.borderColor = displayUrl ? '#e4e8ee' : '#e4e8ee'; e.currentTarget.style.background = displayUrl ? 'transparent' : '#f7f9fb' }}
      >
        {displayUrl ? (
          <>
            <img src={displayUrl} alt="preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            {!uploading && (
              <div style={{
                position: 'absolute', inset: 0, background: 'rgba(14,23,38,.4)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                opacity: 0, transition: 'opacity .15s',
              }}
                onMouseEnter={e => e.currentTarget.style.opacity = 1}
                onMouseLeave={e => e.currentTarget.style.opacity = 0}
              >
                <span style={{ color: '#fff', fontSize: '12.5px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Upload size={14} /> Ganti gambar
                </span>
              </div>
            )}
          </>
        ) : (
          <div style={{ textAlign: 'center', color: '#98a2b3' }}>
            <ImageIcon size={28} style={{ marginBottom: '8px' }} />
            <p style={{ margin: 0, fontSize: '12.5px', fontWeight: 500 }}>Klik untuk upload gambar</p>
            <p style={{ margin: '3px 0 0', fontSize: '11.5px' }}>JPG, PNG — maks 5 MB</p>
          </div>
        )}
        {uploading && (
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(255,255,255,.8)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12.5px', color: '#6b7689' }}>
            Mengupload…
          </div>
        )}
      </div>
      <input
        ref={ref} type="file" accept="image/jpeg,image/jpg,image/png,image/webp"
        style={{ display: 'none' }}
        onChange={e => {
          const file = e.target.files?.[0]
          if (file) onFile(file)
          e.target.value = ''
        }}
      />
    </div>
  )
}

// ── Dialog shell ──────────────────────────────────────────────
function BarangDialog({ open, onOpenChange, title, subtitle, children, footer }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent style={{
        maxWidth: '560px', padding: 0, borderRadius: '18px',
        border: '1px solid #e4e8ee', boxShadow: '0 24px 60px -18px rgba(14,23,38,.34)',
        overflow: 'hidden', gap: 0,
        display: 'flex', flexDirection: 'column', maxHeight: '90vh',
      }}>
        {/* Header — fixed */}
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #eef1f5', paddingRight: '52px', flexShrink: 0 }}>
          <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: '#0e1726' }}>{title}</h3>
          {subtitle && <p style={{ margin: '3px 0 0', fontSize: '12.5px', color: '#6b7689' }}>{subtitle}</p>}
        </div>
        {/* Scrollable body */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {children}
        </div>
        {/* Footer — fixed */}
        <div style={{
          padding: '14px 24px', borderTop: '1px solid #eef1f5',
          background: '#f7f9fb', display: 'flex', gap: '10px', justifyContent: 'flex-end',
          borderRadius: '0 0 18px 18px', flexShrink: 0,
        }}>
          {footer}
        </div>
      </DialogContent>
    </Dialog>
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

// ── Tambah Barang Dialog ──────────────────────────────────────
// Format kode barang mengikuti data asli: ATK + 5 digit, tanpa strip (mis. ATK05214).
const KODE_PREFIX = 'ATK'
const KODE_DIGITS = 5
const KODE_REGEX  = new RegExp(`^${KODE_PREFIX}(\\d+)$`)

function TambahBarangDialog({ open, onOpenChange }) {
  const qc = useQueryClient()
  const { mutateAsync: doCreate, isPending: creating } = useCreateBarang()
  const { mutateAsync: doUpload, isPending: uploading } = useUploadBarangImage()

  // Ambil kode ATK langsung dari API (tidak terpengaruh pencarian/filter di halaman).
  // List backend terurut kodeBarang ASC (max 200/halaman), jadi kode terbesar ada
  // di halaman terakhir. Bila hanya 1 halaman, kedua query memakai key yang sama.
  const { data: firstPage, isLoading: loadingKode } = useBarangList({ search: KODE_PREFIX, limit: 200, page: 1 })
  const lastPageNo = firstPage?.meta?.totalPages ?? 1
  const { data: lastPage } = useBarangList({ search: KODE_PREFIX, limit: 200, page: lastPageNo })

  const nextKode = (() => {
    if (loadingKode) return ''
    const items = [...(firstPage?.data ?? []), ...(lastPage?.data ?? [])]
    const nums = items
      .map(it => it.kodeBarang?.match(KODE_REGEX)?.[1])
      .filter(Boolean)
      .map(n => parseInt(n, 10))
    const next = (nums.length > 0 ? Math.max(...nums) : 0) + 1
    return `${KODE_PREFIX}${String(next).padStart(KODE_DIGITS, '0')}`
  })()

  // kodeBarang null = belum diketik admin -> pakai saran otomatis (nextKode).
  const EMPTY = { kodeBarang: null, namaBarang: '', kategori: KATEGORI_OPTIONS[0], deskripsi: '', satuan: SATUAN_OPTIONS[0], stok: '0', stokMinimum: '5' }
  const [form, setForm] = useState(EMPTY)
  const kodeBarang = form.kodeBarang ?? nextKode
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)

  function handleFileSelected(file) {
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }))
  const isPending = creating || uploading

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      const newBarang = await doCreate({
        kodeBarang:  kodeBarang.trim().toUpperCase(),
        namaBarang:  form.namaBarang.trim(),
        kategori:    form.kategori || undefined,
        deskripsi:   form.deskripsi.trim() || undefined,
        satuan:      form.satuan,
        stok:        Number(form.stok),
        stokMinimum: Number(form.stokMinimum),
      })
      if (imageFile) {
        await doUpload({ id: newBarang.id, file: imageFile })
        qc.invalidateQueries({ queryKey: ['barang'] })
      }
      toast.success('Barang berhasil ditambahkan')
      onOpenChange(false)
    } catch (err) {
      const code = err.response?.data?.error?.code
      toast.error(code === 'DUPLICATE_ENTRY' ? `Kode ${kodeBarang} sudah digunakan` : (err.response?.data?.error?.message ?? 'Gagal menyimpan'))
    }
  }

  return (
    <BarangDialog
      open={open} onOpenChange={onOpenChange}
      title="Tambah Barang"
      subtitle="Tambahkan barang ATK baru ke master data"
      footer={<>
        <DialogBtn onClick={() => onOpenChange(false)} disabled={isPending}>Batal</DialogBtn>
        <DialogBtn type="submit" form="form-tambah-barang" variant="primary" disabled={isPending}>
          {isPending ? 'Menyimpan…' : <><Check size={15} /> Simpan Barang</>}
        </DialogBtn>
      </>}
    >
      <form id="form-tambah-barang" onSubmit={handleSubmit}>
        <div style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <Field label="Kode Barang">
              <input value={kodeBarang} onChange={set('kodeBarang')} required
                placeholder={loadingKode ? 'Memuat kode…' : `mis. ${KODE_PREFIX}00001`}
                style={{ ...inputStyle, fontFamily: "'JetBrains Mono', monospace" }} onFocus={fi} onBlur={bl} />
            </Field>
            <Field label="Kategori">
              <select value={form.kategori} onChange={set('kategori')} style={selectStyle} onFocus={fi} onBlur={bl}>
                {KATEGORI_OPTIONS.map(k => <option key={k}>{k}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Nama Barang">
            <input autoFocus value={form.namaBarang} onChange={set('namaBarang')}
              placeholder="mis. Map Plastik Folio" required style={inputStyle} onFocus={fi} onBlur={bl} />
          </Field>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <Field label="Satuan">
              <select value={form.satuan} onChange={set('satuan')} style={selectStyle} onFocus={fi} onBlur={bl}>
                {SATUAN_OPTIONS.map(s => <option key={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Stok Awal">
              <input value={form.stok} onChange={set('stok')} type="number" min="0"
                style={{ ...inputStyle, fontFamily: "'JetBrains Mono', monospace" }} onFocus={fi} onBlur={bl} />
            </Field>
          </div>
          <Field label="Stok Minimum" hint='Sistem menandai "Menipis" jika stok ≤ nilai ini.'>
            <input value={form.stokMinimum} onChange={set('stokMinimum')} type="number" min="0"
              style={{ ...inputStyle, fontFamily: "'JetBrains Mono', monospace" }} onFocus={fi} onBlur={bl} />
          </Field>
          <Field label="Deskripsi" note="opsional">
            <textarea value={form.deskripsi} onChange={set('deskripsi')} rows={3}
              placeholder="Keterangan singkat tentang barang ini…"
              style={{ ...inputStyle, height: 'auto', padding: '10px 13px', resize: 'vertical', lineHeight: 1.55 }}
              onFocus={fi} onBlur={bl} />
          </Field>
          <Field label="Gambar Barang">
            <ImagePicker preview={imagePreview} onFile={handleFileSelected} uploading={uploading} />
          </Field>
        </div>
      </form>
    </BarangDialog>
  )
}

// ── Edit Barang Dialog ────────────────────────────────────────
function EditBarangDialog({ id, open, onOpenChange }) {
  const qc = useQueryClient()
  const { data: barang, isLoading } = useBarangById(id)
  const { mutateAsync: doUpdate, isPending: updating } = useUpdateBarang()
  const { mutateAsync: doUpload, isPending: uploading } = useUploadBarangImage()

  const [overrides, setOverrides] = useState({})
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)

  const form = barang ? {
    namaBarang:  barang.namaBarang,
    kategori:    barang.kategori ?? KATEGORI_OPTIONS[0],
    deskripsi:   barang.deskripsi ?? '',
    satuan:      barang.satuan,
    stokMinimum: String(barang.stokMinimum),
    ...overrides,
  } : null

  function handleFileSelected(file) {
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const set = key => e => setOverrides(f => ({ ...f, [key]: e.target.value }))
  const isPending = updating || uploading
  async function handleSubmit(e) {
    e.preventDefault()
    try {
      await doUpdate({ id, body: {
        namaBarang:  form.namaBarang.trim(),
        kategori:    form.kategori || undefined,
        deskripsi:   form.deskripsi.trim() || undefined,
        satuan:      form.satuan,
        stokMinimum: Number(form.stokMinimum),
      }})
      if (imageFile) {
        await doUpload({ id, file: imageFile })
        qc.invalidateQueries({ queryKey: ['barang'] })
      }
      toast.success('Barang berhasil diperbarui')
      onOpenChange(false)
    } catch (err) {
      toast.error(err.response?.data?.error?.message ?? 'Gagal menyimpan perubahan')
    }
  }

  return (
    <BarangDialog
      open={open} onOpenChange={onOpenChange}
      title="Edit Barang"
      subtitle={barang ? barang.kodeBarang : '—'}
      footer={<>
        <DialogBtn onClick={() => onOpenChange(false)} disabled={isPending}>Batal</DialogBtn>
        <DialogBtn type="submit" form="form-edit-barang" variant="primary" disabled={isPending || isLoading || !form}>
          {isPending ? 'Menyimpan…' : <><Check size={15} /> Simpan Perubahan</>}
        </DialogBtn>
      </>}
    >
      {isLoading || !form ? (
        <div style={{ padding: '32px 24px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {[200, 120, 160].map(w => (
            <div key={w} style={{ height: '14px', width: `${w}px`, background: '#f7f9fb', borderRadius: '7px' }} />
          ))}
        </div>
      ) : (
        <form id="form-edit-barang" onSubmit={handleSubmit}>
          <div style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Read-only row */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <Field label="Kode Barang" note="tidak dapat diubah">
                <input value={barang?.kodeBarang ?? ''} readOnly
                  style={{ ...roStyle, fontFamily: "'JetBrains Mono', monospace" }} />
              </Field>
              <Field label="Stok Saat Ini" note="kelola via Restock">
                <input value={barang?.stok ?? 0} readOnly
                  style={{ ...roStyle, fontFamily: "'JetBrains Mono', monospace" }} />
              </Field>
            </div>
            {/* Editable fields */}
            <Field label="Nama Barang">
              <input value={form.namaBarang} onChange={set('namaBarang')} required
                style={inputStyle} onFocus={fi} onBlur={bl} />
            </Field>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <Field label="Kategori">
                <select value={form.kategori} onChange={set('kategori')} style={selectStyle} onFocus={fi} onBlur={bl}>
                  {KATEGORI_OPTIONS.map(k => <option key={k}>{k}</option>)}
                </select>
              </Field>
              <Field label="Satuan">
                <select value={form.satuan} onChange={set('satuan')} style={selectStyle} onFocus={fi} onBlur={bl}>
                  {SATUAN_OPTIONS.map(s => <option key={s}>{s}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Stok Minimum" hint='Sistem menandai "Menipis" jika stok ≤ nilai ini.'>
              <input value={form.stokMinimum} onChange={set('stokMinimum')} type="number" min="0"
                style={{ ...inputStyle, fontFamily: "'JetBrains Mono', monospace" }} onFocus={fi} onBlur={bl} />
            </Field>
            <Field label="Deskripsi" note="opsional">
              <textarea value={form.deskripsi} onChange={set('deskripsi')} rows={3}
                placeholder="Keterangan singkat tentang barang ini…"
                style={{ ...inputStyle, height: 'auto', padding: '10px 13px', resize: 'vertical', lineHeight: 1.55 }}
                onFocus={fi} onBlur={bl} />
            </Field>
            <Field label="Gambar Barang">
              <ImagePicker preview={imagePreview} currentUrl={getImageUrl(barang?.gambarUrl)} onFile={handleFileSelected} uploading={uploading} />
            </Field>
          </div>
        </form>
      )}
    </BarangDialog>
  )
}

// ── Status + Code pills ───────────────────────────────────────
function StokPill({ stok, min }) {
  const isEmpty = stok <= 0
  const isLow   = stok <= min
  const style = isEmpty
    ? { background: '#fce4df', color: '#c0341b', border: '1px solid #f4c2b8' }
    : isLow
      ? { background: '#fcefcf', color: '#b45309', border: '1px solid #f3dca0' }
      : { background: '#dcf3e3', color: '#15803d', border: '1px solid #b7e3c4' }
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', height: '23px', padding: '0 9px', borderRadius: '999px', fontSize: '11.5px', fontWeight: 600, ...style }}>
      <span style={{ width: '6px', height: '6px', borderRadius: '999px', background: 'currentColor', opacity: 0.9 }} />
      {isEmpty ? 'Habis' : isLow ? 'Menipis' : 'Normal'}
    </span>
  )
}
function CodePill({ children }) {
  return (
    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 600, fontSize: '12.5px', color: '#1c46c4', background: '#e7eefe', padding: '3px 8px', borderRadius: '6px', display: 'inline-block' }}>
      {children}
    </span>
  )
}
function BtnDanger({ onClick, children }) {
  return (
    <button onClick={onClick} type="button"
      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', height: '33px', padding: '0 12px', borderRadius: '8px', border: '1px solid #f4c2b8', background: '#fff', color: '#c0341b', fontSize: '12.5px', fontWeight: 500, cursor: 'pointer', whiteSpace: 'nowrap', transition: 'background .14s, border-color .14s', fontFamily: 'inherit' }}
      onMouseEnter={e => { e.currentTarget.style.background = '#fce4df'; e.currentTarget.style.borderColor = '#c0341b' }}
      onMouseLeave={e => { e.currentTarget.style.background = '#fff'; e.currentTarget.style.borderColor = '#f4c2b8' }}
    >
      {children}
    </button>
  )
}

// ── Page ─────────────────────────────────────────────────────
export default function BarangListPage() {
  const [searchParams, setSearchParams] = useSearchParams()

  const page          = Number(searchParams.get('page') ?? '1')
  const searchFromUrl = searchParams.get('search') ?? ''
  const kategoriParam = searchParams.get('kategori') ?? ''

  const [searchInput,   setSearchInput]   = useState(searchFromUrl)
  const [dialogTambah,  setDialogTambah]  = useState(false)
  const [editId,        setEditId]        = useState(null)
  const [deleteTarget,  setDeleteTarget]  = useState(null)
  const debounceRef   = useRef(null)
  const searchDirty   = useRef(false)

  useEffect(() => {
    if (!searchDirty.current) return
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      setSearchParams(prev => {
        const next = new URLSearchParams(prev)
        searchInput.trim() ? next.set('search', searchInput.trim()) : next.delete('search')
        next.set('page', '1')
        return next
      })
    }, 400)
    return () => clearTimeout(debounceRef.current)
  }, [searchInput]) // eslint-disable-line react-hooks/exhaustive-deps

  function setParam(key, value) {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev)
      value ? next.set(key, value) : next.delete(key)
      if (key !== 'page') next.set('page', '1')
      return next
    })
  }

  const { data, isLoading } = useBarangList({
    limit: 200,
    ...(searchFromUrl && { search: searchFromUrl }),
  })
  const allItems = data?.data ?? []

  const kategoriOptions = [...new Set(allItems.map(i => i.kategori).filter(Boolean))].sort()
  const filteredItems   = kategoriParam ? allItems.filter(i => i.kategori === kategoriParam) : allItems
  const totalPages      = Math.max(1, Math.ceil(filteredItems.length / LIMIT))
  const safePage        = Math.min(page, totalPages)
  const list            = filteredItems.slice((safePage - 1) * LIMIT, safePage * LIMIT)

  const { mutate: doDelete, isPending: deleting } = useDeleteBarang()
  function handleDelete() {
    doDelete(deleteTarget.id, {
      onSuccess: () => { toast.success(`${deleteTarget.namaBarang} berhasil dihapus`); setDeleteTarget(null) },
      onError: err => {
        toast.error(err.response?.data?.error?.code === 'BARANG_IN_USE'
          ? 'Barang tidak dapat dihapus karena masih ada di permintaan aktif'
          : 'Gagal menghapus barang')
        setDeleteTarget(null)
      },
    })
  }

  const columns = [
    {
      key: '_no', header: 'No', className: 'w-10 text-center',
      render: (_, __, i) => <span style={{ color: '#98a2b3', fontFamily: "'JetBrains Mono', monospace", fontSize: '12.5px' }}>{String((safePage - 1) * LIMIT + i + 1).padStart(2, '0')}</span>,
    },
    {
      key: 'gambarUrl', header: 'Foto',
      render: val => val
        ? <img src={getImageUrl(val)} alt="foto barang" style={{ width: '44px', height: '44px', borderRadius: '9px', objectFit: 'cover', border: '1px solid #e4e8ee', display: 'block' }} />
        : <div style={{ width: '44px', height: '44px', borderRadius: '9px', background: '#f7f9fb', border: '1px solid #e4e8ee', display: 'grid', placeItems: 'center' }}>
            <ImageIcon size={17} style={{ color: '#c8d0dc' }} />
          </div>,
    },
    { key: 'kodeBarang',  header: 'Kode',       render: val => <CodePill>{val}</CodePill> },
    { key: 'namaBarang',  header: 'Nama Barang', render: val => <span style={{ fontWeight: 600, color: '#0e1726' }}>{val}</span> },
    { key: 'kategori',    header: 'Kategori',    render: val => <span style={{ color: '#6b7689' }}>{val ?? '—'}</span> },
    { key: 'satuan',      header: 'Satuan',      className: 'text-center', render: val => <span style={{ color: '#6b7689' }}>{val}</span> },
    {
      key: 'stok', header: 'Stok', className: 'text-right',
      render: (val, row) => <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 600, fontSize: '13.5px', color: row.stok <= row.stokMinimum ? '#b45309' : '#0e1726' }}>{val}</span>,
    },
    {
      key: 'stokMinimum', header: 'Min', className: 'text-right',
      render: val => <span style={{ fontFamily: "'JetBrains Mono', monospace", color: '#6b7689' }}>{val}</span>,
    },
    { key: '_status', header: 'Status', render: (_, row) => <StokPill stok={row.stok} min={row.stokMinimum} /> },
    {
      key: '_aksi', header: 'Aksi', className: 'text-right',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
          <BtnOutline onClick={() => setEditId(row.id)}>
            <Pencil size={11} /> Edit
          </BtnOutline>
          <BtnDanger onClick={() => setDeleteTarget(row)}>
            <Trash2 size={11} /> Hapus
          </BtnDanger>
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Data Barang"
        subtitle="Kelola master data barang ATK di gudang"
        action={
          <BtnPrimary onClick={() => setDialogTambah(true)}>
            <Plus size={16} /> Tambah Barang
          </BtnPrimary>
        }
      />

      <Toolbar
        searchValue={searchInput}
        onSearchChange={e => { searchDirty.current = true; setSearchInput(e.target.value) }}
        searchPlaceholder="Cari kode atau nama barang…"
      >
        <FilterSelect value={kategoriParam} onChange={e => setParam('kategori', e.target.value)}>
          <option value="">Semua Kategori</option>
          {kategoriOptions.map(k => <option key={k} value={k}>{k}</option>)}
        </FilterSelect>
      </Toolbar>

      <DataTable
        columns={columns}
        data={list}
        loading={isLoading}
        emptyTitle="Belum ada barang"
        emptyDescription={kategoriParam ? `Tidak ada barang dengan kategori "${kategoriParam}".` : 'Klik "+ Tambah Barang" untuk memulai inventori.'}
        page={safePage}
        totalPages={totalPages}
        onPageChange={p => setParam('page', String(p))}
      />

      <TambahBarangDialog
        key={String(dialogTambah)}
        open={dialogTambah}
        onOpenChange={setDialogTambah}
      />

      <EditBarangDialog
        key={editId ?? 'edit-none'}
        id={editId}
        open={!!editId}
        onOpenChange={open => !open && setEditId(null)}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={open => !open && setDeleteTarget(null)}
        title="Hapus Barang"
        description={`Yakin ingin menghapus "${deleteTarget?.namaBarang}"? Tindakan ini tidak dapat dibatalkan.`}
        confirmText="Hapus"
        variant="destructive"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </>
  )
}
