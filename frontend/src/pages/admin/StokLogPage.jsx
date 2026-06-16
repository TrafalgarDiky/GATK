import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal } from 'lucide-react'
import toast from 'react-hot-toast'
import { PageHeader } from '@/components/shared/PageHeader'
import { DataTable } from '@/components/shared/DataTable'
import { Card, CardHead, BtnPrimary } from '@/components/shared/GatkUI'
import { useStokLogList, usePenyesuaianStok } from '@/hooks/useStok'
import { useBarangList } from '@/hooks/useBarang'

// ── Constants ─────────────────────────────────────────────────
const JENIS_LABELS = {
  RESTOCK:               'Restock',
  PENYESUAIAN:           'Penyesuaian',
  PERMINTAAN_DISETUJUI:  'Permintaan',
}
const JENIS_STYLE = {
  RESTOCK:              { background: '#dcf3e3', color: '#15803d', border: '1px solid #b7e3c4' },
  PENYESUAIAN:          { background: '#fcefcf', color: '#b45309', border: '1px solid #f3dca0' },
  PERMINTAAN_DISETUJUI: { background: '#fee2e2', color: '#b91c1c', border: '1px solid #fca5a5' },
}
const JENIS_OPTIONS = Object.entries(JENIS_LABELS).map(([v, l]) => ({ value: v, label: l }))
const LIMIT = 10

const JENIS_PENYESUAIAN_OPTIONS = [
  { value: 'Koreksi Stok',   label: 'Koreksi Stok' },
  { value: 'Kehilangan',     label: 'Kehilangan' },
  { value: 'Kerusakan',      label: 'Kerusakan' },
  { value: 'Hibah / Donasi', label: 'Hibah / Donasi' },
  { value: 'Pengembalian',   label: 'Pengembalian' },
  { value: 'Lainnya',        label: 'Lainnya' },
]
const EMPTY_FORM = {
  barangId: '',
  perubahan: '',
  keterangan: JENIS_PENYESUAIAN_OPTIONS[0].value,
}

// ── Shared field styles ───────────────────────────────────────
const INPUT_BASE = {
  height: '42px', padding: '0 13px', borderRadius: '10px',
  border: '1px solid #e4e8ee', background: '#fff', color: '#0e1726',
  fontSize: '13.5px', width: '100%', outline: 'none',
  transition: 'border-color .14s, box-shadow .14s', fontFamily: 'inherit',
}
const SELECT_BASE = {
  ...INPUT_BASE,
  padding: '0 36px 0 13px', appearance: 'none', cursor: 'pointer',
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236b7689' stroke-width='2.2' stroke-linecap='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
  backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center',
}
function onFocus(e) { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3.5px rgba(37,99,235,.14)' }
function onBlur(e)  { e.target.style.borderColor = '#e4e8ee'; e.target.style.boxShadow = 'none' }

// ── Sub-components ────────────────────────────────────────────
function JenisBadge({ value }) {
  const s = JENIS_STYLE[value] ?? { background: '#eef1f6', color: '#3c4658', border: '1px solid #dfe4ec' }
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', height: '23px', padding: '0 10px',
      borderRadius: '999px', fontSize: '11.5px', fontWeight: 600, whiteSpace: 'nowrap', ...s,
    }}>
      {JENIS_LABELS[value] ?? value}
    </span>
  )
}

function KodeBadge({ kode }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', height: '22px', padding: '0 9px',
      borderRadius: '6px', fontSize: '11.5px', fontWeight: 700,
      background: '#dceefb', color: '#1d6fb8', border: '1px solid #b3ddf5',
      fontFamily: "'JetBrains Mono', monospace", whiteSpace: 'nowrap',
    }}>
      {kode}
    </span>
  )
}

function Field({ label, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
      <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#3c4658' }}>{label}</label>
      {children}
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────
export default function StokLogPage() {
  const [sp, setSp] = useSearchParams()
  const page        = parseInt(sp.get('page') || '1', 10)
  const filterJenis = sp.get('jenis')  || ''
  const search      = sp.get('search') || ''

  const [searchInput, setSearchInput] = useState(search)
  const debounceRef = useRef(null)

  const [showForm, setShowForm] = useState(false)
  const [form, setForm]         = useState(EMPTY_FORM)

  const { data, isLoading } = useStokLogList({
    page, limit: LIMIT,
    ...(filterJenis && { jenis: filterJenis }),
    ...(search      && { search }),
  })
  const { data: barangData } = useBarangList({ limit: 200 })
  const penyesuaian = usePenyesuaianStok()

  const rows    = data?.data ?? []
  const meta    = data?.meta ?? {}
  const barangs = barangData?.data ?? []

  function setParam(key, value) {
    setSp(prev => {
      const n = new URLSearchParams(prev)
      value ? n.set(key, value) : n.delete(key)
      if (key !== 'page') n.set('page', '1')
      return n
    })
  }

  function handleSearch(val) {
    setSearchInput(val)
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => setParam('search', val.trim()), 400)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      await penyesuaian.mutateAsync({
        barangId:   form.barangId,
        perubahan:  Number(form.perubahan),
        keterangan: form.keterangan,
      })
      toast.success('Penyesuaian stok berhasil dicatat')
      setForm(EMPTY_FORM)
      setShowForm(false)
    } catch (err) {
      toast.error(err?.response?.data?.error?.message ?? 'Gagal menyesuaikan stok')
    }
  }

  // ── Table columns ───────────────────────────────────────────
  const columns = [
    {
      key: 'createdAt', header: 'Waktu',
      render: v => (
        <span style={{ color: '#6b7689', fontSize: '12.5px', whiteSpace: 'nowrap' }}>
          {new Date(v).toLocaleString('id-ID', {
            day: 'numeric', month: 'numeric', year: 'numeric',
            hour: '2-digit', minute: '2-digit',
          })}
        </span>
      ),
    },
    {
      key: 'barang', header: 'Kode',
      render: (_, row) => <KodeBadge kode={row.barang?.kodeBarang ?? '—'} />,
    },
    {
      key: '_nama', header: 'Nama Barang',
      render: (_, row) => (
        <span style={{ fontWeight: 600, color: '#0e1726', fontSize: '13.5px' }}>
          {row.barang?.namaBarang ?? '—'}
        </span>
      ),
    },
    {
      key: 'jenis', header: 'Tipe',
      render: v => <JenisBadge value={v} />,
    },
    {
      key: 'perubahan', header: 'Perubahan', className: 'text-right',
      render: v => (
        <span style={{
          fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: '13.5px',
          color: v >= 0 ? '#15803d' : '#c0341b',
        }}>
          {v >= 0 ? `+${v}` : v}
        </span>
      ),
    },
    {
      key: 'referensiLabel', header: 'Referensi',
      render: (v, row) => (
        <span style={{
          fontSize: '12.5px', color: '#6b7689',
          fontFamily: row.jenis === 'PERMINTAAN_DISETUJUI' ? "'JetBrains Mono', monospace" : 'inherit',
        }}>
          {v ?? '—'}
        </span>
      ),
    },
    {
      key: 'admin', header: 'Oleh',
      render: (_, row) => (
        <span style={{ fontSize: '13px', color: '#3c4658' }}>
          {row.admin?.nama ?? '—'}
        </span>
      ),
    },
    {
      key: 'stokSesudah', header: 'Sisa', className: 'text-right',
      render: v => (
        <span style={{
          fontFamily: "'JetBrains Mono', monospace", fontWeight: 700,
          fontSize: '13.5px', color: '#0e1726',
        }}>
          {v ?? '—'}
        </span>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Log Stok"
        subtitle="Riwayat seluruh pergerakan stok barang"
        action={
          <BtnPrimary onClick={() => setShowForm(f => !f)}>
            <SlidersHorizontal size={16} />
            {showForm ? 'Tutup Form' : 'Penyesuaian Stok'}
          </BtnPrimary>
        }
      />

      {/* ── Penyesuaian Form ─────────────────────────────────── */}
      {showForm && (
        <Card style={{ marginBottom: '20px' }}>
          <CardHead title="Penyesuaian Stok Manual" sub="Catat koreksi stok tanpa melalui permintaan" />
          <form onSubmit={handleSubmit} style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <Field label="Barang">
              <select
                required value={form.barangId}
                onChange={e => setForm(f => ({ ...f, barangId: e.target.value }))}
                style={SELECT_BASE} onFocus={onFocus} onBlur={onBlur}
              >
                <option value="">Pilih barang…</option>
                {barangs.map(b => (
                  <option key={b.id} value={b.id}>{b.namaBarang} (stok: {b.stok})</option>
                ))}
              </select>
            </Field>
            <div style={{ display: 'grid', gridTemplateColumns: '0.8fr 2fr auto', gap: '14px', alignItems: 'end' }}>
              <Field label="Perubahan (+/-)">
                <input
                  type="number" required placeholder="mis: -5 atau 10"
                  value={form.perubahan}
                  onChange={e => setForm(f => ({ ...f, perubahan: e.target.value }))}
                  style={{ ...INPUT_BASE, fontFamily: "'JetBrains Mono', monospace" }}
                  onFocus={onFocus} onBlur={onBlur}
                />
              </Field>
              <Field label="Keterangan">
                <select
                  required value={form.keterangan}
                  onChange={e => setForm(f => ({ ...f, keterangan: e.target.value }))}
                  style={SELECT_BASE} onFocus={onFocus} onBlur={onBlur}
                >
                  {JENIS_PENYESUAIAN_OPTIONS.map(o => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </Field>
              <BtnPrimary type="submit" disabled={penyesuaian.isPending}>
                {penyesuaian.isPending ? 'Menyimpan…' : 'Simpan'}
              </BtnPrimary>
            </div>
          </form>
        </Card>
      )}

      {/* ── Filters ──────────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
        {/* Search */}
        <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: '400px' }}>
          <Search size={15} style={{
            position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)',
            color: '#9aa3b0', pointerEvents: 'none',
          }} />
          <input
            type="text"
            placeholder="Cari kode, nama, atau referensi..."
            value={searchInput}
            onChange={e => handleSearch(e.target.value)}
            style={{
              height: '38px', padding: '0 13px 0 36px', borderRadius: '10px',
              border: '1px solid #e4e8ee', background: '#fff', color: '#0e1726',
              fontSize: '13.5px', width: '100%', outline: 'none',
              transition: 'border-color .14s, box-shadow .14s', fontFamily: 'inherit',
            }}
            onFocus={e => { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3.5px rgba(37,99,235,.14)' }}
            onBlur={e => { e.target.style.borderColor = '#e4e8ee'; e.target.style.boxShadow = 'none' }}
          />
        </div>

        {/* Jenis filter */}
        <div style={{ position: 'relative', flexShrink: 0 }}>
          <select
            value={filterJenis}
            onChange={e => setParam('jenis', e.target.value)}
            style={{
              height: '38px', padding: '0 36px 0 13px', borderRadius: '10px',
              border: '1px solid #e4e8ee', background: '#fff', color: '#0e1726',
              fontSize: '13.5px', outline: 'none', appearance: 'none', cursor: 'pointer',
              fontFamily: 'inherit',
              backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236b7689' stroke-width='2.2' stroke-linecap='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
              backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center',
            }}
            onFocus={e => { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3.5px rgba(37,99,235,.14)' }}
            onBlur={e => { e.target.style.borderColor = '#e4e8ee'; e.target.style.boxShadow = 'none' }}
          >
            <option value="">Semua Tipe</option>
            {JENIS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      </div>

      {/* ── Table ────────────────────────────────────────────── */}
      <DataTable
        columns={columns}
        data={rows}
        loading={isLoading}
        emptyTitle="Belum ada log stok"
        emptyDescription="Log akan terbentuk setelah ada restock, penyesuaian, atau permintaan disetujui"
        page={page}
        totalPages={meta.totalPages ?? 1}
        onPageChange={p => setParam('page', String(p))}
      />
    </>
  )
}
