import { ChevronLeft, ChevronRight } from 'lucide-react'
import { LoadingSkeleton } from './LoadingSkeleton'
import { EmptyState } from './EmptyState'

/**
 * DataTable — generic paginated table.
 *
 * columns: Array<{ key, header, render?: (value, row, index) => ReactNode, className? }>
 * data: Array<object>
 * loading: boolean
 * emptyTitle: string
 * emptyDescription?: string
 * emptyAction?: ReactNode
 * page: number (1-based)
 * totalPages: number
 * onPageChange: (page: number) => void
 */
export function DataTable({
  columns = [],
  data = [],
  loading = false,
  emptyTitle = 'Tidak ada data',
  emptyDescription,
  emptyAction,
  page = 1,
  totalPages = 1,
  onPageChange,
}) {
  if (loading) return <LoadingSkeleton variant="table" />

  if (!data.length) {
    return (
      <div className="rounded-lg border border-border bg-card">
        <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
      </div>
    )
  }

  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/30">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider whitespace-nowrap ${col.className ?? ''}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, rowIndex) => (
              <tr
                key={row.id ?? rowIndex}
                className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors"
              >
                {columns.map((col) => (
                  <td key={col.key} className={`px-4 py-3 text-foreground ${col.className ?? ''}`}>
                    {col.render
                      ? col.render(row[col.key], row, rowIndex)
                      : (row[col.key] ?? '-')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 border-t border-border">
          <span className="text-xs text-muted-foreground">
            Halaman {page} dari {totalPages}
          </span>
          <div className="flex gap-1">
            <button
              onClick={() => onPageChange?.(page - 1)}
              disabled={page <= 1}
              className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-input bg-background text-foreground hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              onClick={() => onPageChange?.(page + 1)}
              disabled={page >= totalPages}
              className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-input bg-background text-foreground hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
