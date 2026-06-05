import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { PageHeader } from '@/components/shared/PageHeader'
import { ErrorAlert } from '@/components/shared/ErrorAlert'
import { Card, CardHead, BtnPrimary, BtnOutline } from '@/components/shared/GatkUI'
import { useCreateBarang } from '@/hooks/useBarang'

const KATEGORI_OPTIONS = ['Alat Tulis', 'Kertas', 'Perkakas', 'Lainnya']
const SATUAN_OPTIONS   = ['pcs', 'rim', 'box', 'pack', 'lusin', 'buah']

const selectStyle = {
  height: '42px', padding: '0 36px 0 13px', borderRadius: '10px',
  border: '1px solid #e4e8ee', background: '#fff', color: '#0e1726',
  fontSize: '13.5px', width: '100%', outline: 'none', boxSizing: 'border-box',
  appearance: 'none', cursor: 'pointer', fontFamily: 'inherit',
  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236b7689' stroke-width='2.2' stroke-linecap='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
  backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center',
}

const inputStyle = {
  height: '42px', padding: '0 13px', borderRadius: '10px',
  border: '1px solid #e4e8ee', background: '#fff', color: '#0e1726',
  fontSize: '13.5px', width: '100%', outline: 'none', boxSizing: 'border-box',
  transition: 'border-color .14s, box-shadow .14s', fontFamily: 'inherit',
}
function focus(e) { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3.5px rgba(37,99,235,.14)' }
function blur(e)  { e.target.style.borderColor = '#e4e8ee'; e.target.style.boxShadow = 'none' }

function Field({ label, required, hint, children }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
      <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#3c4658' }}>
        {label}{required && <span style={{ color: '#c0341b', marginLeft: '2px' }}>*</span>}
      </label>
      {children}
      {hint && <span style={{ fontSize: '11.5px', color: '#6b7689' }}>{hint}</span>}
    </div>
  )
}

export default function BarangCreatePage() {
  const navigate = useNavigate()
  const { mutate, isPending } = useCreateBarang()

  const [form, setForm] = useState({
    kodeBarang: '', namaBarang: '', kategori: KATEGORI_OPTIONS[0],
    deskripsi: '', satuan: '', stok: '0', stokMinimum: '0',
  })
  const [apiError, setApiError] = useState(null)
  const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }))

  function handleSubmit(e) {
    e.preventDefault()
    setApiError(null)
    mutate({
      kodeBarang:  form.kodeBarang,
      namaBarang:  form.namaBarang,
      kategori:    form.kategori || undefined,
      deskripsi:   form.deskripsi || undefined,
      satuan:      form.satuan,
      stok:        Number(form.stok),
      stokMinimum: Number(form.stokMinimum),
    }, {
      onSuccess: () => { toast.success('Barang berhasil ditambahkan'); navigate('/admin/barang') },
      onError: (err) => setApiError(err.response?.data?.error),
    })
  }

  return (
    <>
      <PageHeader
        title="Tambah Barang"
        subtitle="Tambah barang baru ke inventori ATK"
        action={<BtnOutline onClick={() => navigate('/admin/barang')}>← Kembali</BtnOutline>}
      />

      <div style={{ maxWidth: '560px' }}>
        <Card>
          <CardHead title="Form Tambah Barang" sub="Tambahkan barang ATK baru ke master data" />
          <div style={{ padding: '20px 22px' }}>
            {apiError && (
              <div style={{ marginBottom: '16px' }}>
                <ErrorAlert message={apiError.message} details={apiError.details} />
              </div>
            )}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <Field label="Kode Barang" required>
                  <input value={form.kodeBarang} onChange={set('kodeBarang')} placeholder="mis. ATK-001"
                    required style={{ ...inputStyle, fontFamily: "'JetBrains Mono', monospace" }} onFocus={focus} onBlur={blur} />
                </Field>
                <Field label="Kategori">
                  <select value={form.kategori} onChange={set('kategori')} style={selectStyle} onFocus={focus} onBlur={blur}>
                    {KATEGORI_OPTIONS.map(k => <option key={k}>{k}</option>)}
                  </select>
                </Field>
              </div>

              <Field label="Nama Barang" required>
                <input value={form.namaBarang} onChange={set('namaBarang')} placeholder="Nama lengkap barang"
                  required style={inputStyle} onFocus={focus} onBlur={blur} />
              </Field>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <Field label="Satuan" required>
                  <select value={form.satuan} onChange={set('satuan')} required style={selectStyle} onFocus={focus} onBlur={blur}>
                    <option value="">Pilih satuan…</option>
                    {SATUAN_OPTIONS.map(s => <option key={s}>{s}</option>)}
                  </select>
                </Field>
                <Field label="Deskripsi">
                  <input value={form.deskripsi} onChange={set('deskripsi')} placeholder="Opsional…"
                    style={inputStyle} onFocus={focus} onBlur={blur} />
                </Field>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <Field label="Stok Awal">
                  <input value={form.stok} onChange={set('stok')} type="number" min="0"
                    style={{ ...inputStyle, fontFamily: "'JetBrains Mono', monospace" }} onFocus={focus} onBlur={blur} />
                </Field>
                <Field label="Stok Minimum" hint="Sistem memberi peringatan saat stok ≤ nilai ini">
                  <input value={form.stokMinimum} onChange={set('stokMinimum')} type="number" min="0"
                    style={{ ...inputStyle, fontFamily: "'JetBrains Mono', monospace" }} onFocus={focus} onBlur={blur} />
                </Field>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '4px' }}>
                <BtnOutline type="button" onClick={() => navigate('/admin/barang')} disabled={isPending}>Batal</BtnOutline>
                <BtnPrimary type="submit" disabled={isPending}>{isPending ? 'Menyimpan…' : 'Simpan Barang'}</BtnPrimary>
              </div>
            </form>
          </div>
        </Card>
      </div>
    </>
  )
}
