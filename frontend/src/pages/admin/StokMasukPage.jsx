import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import toast from 'react-hot-toast'
import { PageHeader } from '@/components/shared/PageHeader'
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton'
import { EmptyState } from '@/components/shared/EmptyState'
import { Card, CardHead, BtnPrimary, FilterSelect, CodePill } from '@/components/shared/GatkUI'
import { useStokMasukList, useAddStokMasuk } from '@/hooks/useStok'
import { useBarangList } from '@/hooks/useBarang'

const LIMIT = 10
const SUMBER_OPTIONS = ['PEMBELIAN', 'TRANSFER ANTAR CABANG', 'LAINNYA']
const EMPTY_FORM = { barangId: '', jumlahMasuk: '', sumber: '', tanggal: '' }

const inputStyle = {
  height: '42px', padding: '0 13px', borderRadius: '10px',
  border: '1px solid #e4e8ee', background: '#fff', color: '#0e1726',
  fontSize: '13.5px', width: '100%', outline: 'none',
  transition: 'border-color .14s, box-shadow .14s', fontFamily: 'inherit',
}

function Field({ label, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
      <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#3c4658' }}>{label}</label>
      {children}
    </div>
  )
}

function focus(e) { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3.5px rgba(37,99,235,.14)' }
function blur(e)  { e.target.style.borderColor = '#e4e8ee'; e.target.style.boxShadow = 'none' }

export default function StokMasukPage() {
  const [sp, setSp] = useSearchParams()
  const page           = parseInt(sp.get('page') || '1', 10)
  const filterBarangId = sp.get('barangId') || ''

  const [form, setForm] = useState(EMPTY_FORM)

  const { data, isLoading } = useStokMasukList({
    page, limit: LIMIT,
    ...(filterBarangId && { barangId: filterBarangId }),
  })
  const { data: barangData } = useBarangList({ limit: 200 })
  const addMasuk = useAddStokMasuk()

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

  async function handleSubmit(e) {
    e.preventDefault()
    try {
      await addMasuk.mutateAsync({
        barangId:    form.barangId,
        jumlahMasuk: Number(form.jumlahMasuk),
        sumber:      form.sumber,
        tanggal:     new Date(form.tanggal).toISOString(),
      })
      toast.success('Stok berhasil ditambahkan')
      setForm(EMPTY_FORM)
    } catch (err) {
      toast.error(err?.response?.data?.error?.message ?? 'Gagal menambah stok')
    }
  }

  const selectStyle = {
    ...inputStyle,
    padding: '0 36px 0 13px', appearance: 'none', cursor: 'pointer',
    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236b7689' stroke-width='2.2' stroke-linecap='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
    backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center',
  }

  // Client-side barang lookup (already fetched for the form select)
  const barangById = barangs.length > 0
    ? Object.fromEntries(barangs.map(b => [b.id, b]))
    : {}

  return (
    <>
      <PageHeader title="Restock Barang" subtitle="Tambah stok masuk ke gudang" />

      {/* Add form */}
      <Card style={{ marginBottom: '20px' }}>
        <CardHead title="Tambah Stok Masuk" sub="Catat barang yang masuk ke gudang" />
        <form onSubmit={handleSubmit} style={{ padding: '20px 22px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr 1.2fr 1fr auto', gap: '14px', alignItems: 'end' }}>
            <Field label="Barang">
              <select required value={form.barangId} onChange={e => setForm(f => ({ ...f, barangId: e.target.value }))}
                style={selectStyle} onFocus={focus} onBlur={blur}>
                <option value="">Pilih barang…</option>
                {barangs.map(b => (
                  <option key={b.id} value={b.id}>{b.namaBarang} ({b.kodeBarang}) — stok: {b.stok}</option>
                ))}
              </select>
            </Field>
            <Field label="Jumlah Masuk">
              <input type="number" required min="1" value={form.jumlahMasuk}
                onChange={e => setForm(f => ({ ...f, jumlahMasuk: e.target.value }))}
                style={{ ...inputStyle, fontFamily: "'JetBrains Mono', monospace" }} onFocus={focus} onBlur={blur} />
            </Field>
            <Field label="Sumber">
              <select required value={form.sumber} onChange={e => setForm(f => ({ ...f, sumber: e.target.value }))}
                style={selectStyle} onFocus={focus} onBlur={blur}>
                <option value="">Pilih sumber…</option>
                {SUMBER_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Tanggal Masuk">
              <input type="date" required value={form.tanggal}
                onChange={e => setForm(f => ({ ...f, tanggal: e.target.value }))}
                style={inputStyle} onFocus={focus} onBlur={blur} />
            </Field>
            <BtnPrimary type="submit" disabled={addMasuk.isPending}>
              {addMasuk.isPending ? 'Menyimpan…' : 'Simpan'}
            </BtnPrimary>
          </div>
        </form>
      </Card>

      {/* History — single card with CardHead + table, matching prototype layout */}
      <Card>
        <CardHead
          title="Riwayat Stok Masuk"
          sub="Catatan restock terakhir"
          right={
            <FilterSelect
              value={filterBarangId}
              onChange={e => setParam('barangId', e.target.value)}
              style={{ height: '36px', minWidth: '160px' }}
            >
              <option value="">Semua Barang</option>
              {barangs.map(b => <option key={b.id} value={b.id}>{b.namaBarang}</option>)}
            </FilterSelect>
          }
        />

        {isLoading ? (
          <div style={{ padding: '20px 22px' }}>
            <LoadingSkeleton variant="list" />
          </div>
        ) : rows.length === 0 ? (
          <EmptyState
            title="Belum ada data stok masuk"
            description="Data akan muncul setelah pertama kali melakukan restock"
          />
        ) : (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
                <thead>
                  <tr>
                    {['Tanggal', 'Kode', 'Nama Barang', 'Jumlah', 'Sumber'].map((h, i) => (
                      <th key={h} style={{
                        textAlign: i === 3 ? 'right' : 'left',
                        fontSize: '11px', fontWeight: 700, letterSpacing: '.07em',
                        textTransform: 'uppercase', color: '#6b7689',
                        padding: '12px 16px', borderBottom: '1px solid #e4e8ee',
                        whiteSpace: 'nowrap', background: '#f7f9fb',
                      }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => {
                    const barang = barangById[row.barangId]
                    return (
                      <tr
                        key={row.id ?? i}
                        style={{ transition: 'background .12s' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#f7f9fb'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <td style={{ padding: '14px 16px', borderBottom: i < rows.length - 1 ? '1px solid #eef1f5' : 0, verticalAlign: 'middle' }}>
                          <span style={{ fontFamily: "'JetBrains Mono', monospace", color: '#6b7689', fontSize: '12.5px' }}>
                            {new Date(row.tanggal).toLocaleDateString('id-ID')}
                          </span>
                        </td>
                        <td style={{ padding: '14px 16px', borderBottom: i < rows.length - 1 ? '1px solid #eef1f5' : 0, verticalAlign: 'middle' }}>
                          {barang ? <CodePill>{barang.kodeBarang}</CodePill> : <span style={{ color: '#98a2b3' }}>—</span>}
                        </td>
                        <td style={{ padding: '14px 16px', borderBottom: i < rows.length - 1 ? '1px solid #eef1f5' : 0, verticalAlign: 'middle' }}>
                          <span style={{ fontWeight: 600, color: '#0e1726' }}>{barang?.namaBarang ?? '—'}</span>
                        </td>
                        <td style={{ padding: '14px 16px', borderBottom: i < rows.length - 1 ? '1px solid #eef1f5' : 0, verticalAlign: 'middle', textAlign: 'right' }}>
                          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 600, color: '#15803d', fontSize: '13.5px' }}>
                            +{row.jumlahMasuk}
                          </span>
                        </td>
                        <td style={{ padding: '14px 16px', borderBottom: i < rows.length - 1 ? '1px solid #eef1f5' : 0, verticalAlign: 'middle' }}>
                          {/* Sumber — badge-slate b-plain (no dot) matching prototype */}
                          <span style={{
                            display: 'inline-flex', alignItems: 'center',
                            height: '23px', padding: '0 9px', borderRadius: '999px',
                            fontSize: '11.5px', fontWeight: 600,
                            background: '#eef1f6', color: '#3c4658', border: '1px solid #dfe4ec',
                          }}>
                            {row.sumber}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination — only when needed */}
            {meta.totalPages > 1 && (
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '12px 16px', borderTop: '1px solid #eef1f5',
              }}>
                <span style={{ fontSize: '12px', color: '#6b7689' }}>
                  Halaman {page} dari {meta.totalPages}
                </span>
                <div style={{ display: 'flex', gap: '6px' }}>
                  {[
                    { icon: ChevronLeft, disabled: page <= 1, onClick: () => setParam('page', String(page - 1)) },
                    { icon: ChevronRight, disabled: page >= meta.totalPages, onClick: () => setParam('page', String(page + 1)) },
                  ].map(({ icon: Icon, disabled, onClick }) => (
                    <button
                      key={Icon.displayName}
                      onClick={onClick}
                      disabled={disabled}
                      style={{
                        width: '32px', height: '32px', borderRadius: '8px',
                        border: '1px solid #e4e8ee', background: '#fff',
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        color: '#3c4658', cursor: disabled ? 'not-allowed' : 'pointer',
                        opacity: disabled ? 0.4 : 1,
                      }}
                    >
                      <Icon size={14} />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </Card>
    </>
  )
}
