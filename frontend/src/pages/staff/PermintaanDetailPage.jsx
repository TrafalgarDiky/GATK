import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { usePermintaanById, useCancelPermintaan } from '@/hooks/usePermintaan'
import { STATUS_ADMIN } from '@/utils/statusConfig'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton'

export default function PermintaanDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [confirmOpen, setConfirmOpen] = useState(false)

  const { data: permintaan, isLoading } = usePermintaanById(id)
  const cancelMutation = useCancelPermintaan()

  const statusLabel = permintaan
    ? (STATUS_ADMIN[permintaan.statusAdmin]?.label ?? permintaan.statusAdmin)
    : ''

  function handleCancel() {
    cancelMutation.mutate(
      { id },
      {
        onSuccess: () => {
          toast.success('Permintaan berhasil dibatalkan.')
          navigate('/staff/permintaan')
        },
        onError: (err) => {
          const msg = err.response?.data?.error?.message ?? 'Gagal membatalkan permintaan.'
          toast.error(msg)
          setConfirmOpen(false)
        },
      }
    )
  }

  if (isLoading) return <LoadingSkeleton variant="card" />

  if (!permintaan) {
    return (
      <div className="p-6 text-center text-muted-foreground">Permintaan tidak ditemukan.</div>
    )
  }

  const canCancel = permintaan.statusAdmin === 'MENUNGGU_ADMIN'
  const showRejectionNote = permintaan.statusAdmin === 'DITOLAK_ADMIN' && permintaan.catatanAdmin

  return (
    <div className="space-y-6">
      <PageHeader
        title={permintaan.kodePermintaan}
        subtitle={statusLabel}
        action={
          <div className="flex gap-2">
            {canCancel && (
              <button
                onClick={() => setConfirmOpen(true)}
                className="inline-flex items-center px-3 py-2 text-sm rounded-md bg-destructive text-white hover:bg-destructive/90 transition-colors"
              >
                Batalkan
              </button>
            )}
            <button
              onClick={() => navigate('/staff/permintaan')}
              className="inline-flex items-center px-3 py-2 text-sm rounded-md border border-input bg-background hover:bg-accent transition-colors"
            >
              Kembali
            </button>
          </div>
        }
      />

      {/* Info Section */}
      <div className="rounded-lg border bg-card p-5 space-y-3">
        <div className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
          <div>
            <span className="text-muted-foreground">Kode Permintaan</span>
            <p className="font-medium">{permintaan.kodePermintaan}</p>
          </div>
          <div>
            <span className="text-muted-foreground">Tanggal</span>
            <p className="font-medium">
              {new Date(permintaan.createdAt).toLocaleDateString('id-ID', {
                day: '2-digit', month: 'long', year: 'numeric',
              })}
            </p>
          </div>
          <div>
            <span className="text-muted-foreground">Status</span>
            <div className="mt-0.5">
              <StatusBadge type="admin" value={permintaan.statusAdmin} />
            </div>
          </div>
          {permintaan.catatanAdmin && !showRejectionNote && (
            <div>
              <span className="text-muted-foreground">Catatan Admin</span>
              <p className="font-medium">{permintaan.catatanAdmin}</p>
            </div>
          )}
        </div>
      </div>

      {/* Rejection Note Warning Box */}
      {showRejectionNote && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
          <p className="font-semibold mb-1">Alasan Penolakan</p>
          <p>{permintaan.catatanAdmin}</p>
        </div>
      )}

      {/* Items Table */}
      <div className="rounded-lg border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 border-b">
            <tr>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Nama Barang</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Kode</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Satuan</th>
              <th className="px-4 py-3 text-right font-medium text-muted-foreground">Jumlah Diminta</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {(permintaan.items ?? []).map((item) => (
              <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                <td className="px-4 py-3">{item.barang?.namaBarang ?? '-'}</td>
                <td className="px-4 py-3 text-muted-foreground">{item.barang?.kodeBarang ?? '-'}</td>
                <td className="px-4 py-3 text-muted-foreground">{item.barang?.satuan ?? '-'}</td>
                <td className="px-4 py-3 text-right font-medium">{item.jumlahDiminta}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Batalkan Permintaan"
        description={`Apakah Anda yakin ingin membatalkan permintaan ${permintaan.kodePermintaan}? Tindakan ini tidak dapat diurungkan.`}
        confirmText="Ya, Batalkan"
        cancelText="Tidak"
        onConfirm={handleCancel}
        loading={cancelMutation.isPending}
        variant="destructive"
      />
    </div>
  )
}
