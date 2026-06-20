import { ChevronLeft, ChevronRight } from 'lucide-react'
import { LoadingSkeleton } from './LoadingSkeleton'
import { EmptyState } from './EmptyState'

/**
 * DataTable — generic paginated table matching GATK design.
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
      <div style={{ background: '#fff', border: '1px solid #e4e8ee', borderRadius: '13px', boxShadow: '0 1px 2px rgba(14,23,38,.05)' }}>
        <EmptyState title={emptyTitle} description={emptyDescription} action={emptyAction} />
      </div>
    )
  }

  return (
    <div style={{ background: '#fff', border: '1px solid #e4e8ee', borderRadius: '13px', boxShadow: '0 1px 2px rgba(14,23,38,.05), 0 1px 3px rgba(14,23,38,.04)', overflow: 'hidden' }}>
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
          <thead>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={col.className ?? ''}
                  style={{
                    textAlign: col.className?.includes('text-right') ? 'right'
                      : col.className?.includes('text-center') ? 'center' : 'left',
                    fontSize: '11px',
                    fontWeight: 700,
                    letterSpacing: '.07em',
                    textTransform: 'uppercase',
                    color: '#6b7689',
                    padding: '12px 16px',
                    borderBottom: '1px solid #e4e8ee',
                    whiteSpace: 'nowrap',
                    background: '#f7f9fb',
                    ...col.style,
                  }}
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
                style={{ transition: 'background .12s' }}
                onMouseEnter={e => e.currentTarget.style.background = '#f7f9fb'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={col.className ?? ''}
                    style={{
                      padding: '14px 16px',
                      borderBottom: '1px solid #eef1f5',
                      verticalAlign: 'middle',
                      textAlign: col.className?.includes('text-right') ? 'right'
                        : col.className?.includes('text-center') ? 'center' : 'left',
                      ...col.style,
                    }}
                  >
                    {col.render
                      ? col.render(row[col.key], row, rowIndex)
                      : (row[col.key] ?? '—')}
                  </td>
                ))}
              </tr>
            ))}
            {/* Remove bottom border on last row */}
            <style>{`tbody tr:last-child td { border-bottom: 0; }`}</style>
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '12px 16px', borderTop: '1px solid #eef1f5',
          }}
        >
          <span style={{ fontSize: '12px', color: '#6b7689' }}>
            Halaman {page} dari {totalPages}
          </span>
          <div style={{ display: 'flex', gap: '6px' }}>
            <PagBtn onClick={() => onPageChange?.(page - 1)} disabled={page <= 1}>
              <ChevronLeft size={14} />
            </PagBtn>
            <PagBtn onClick={() => onPageChange?.(page + 1)} disabled={page >= totalPages}>
              <ChevronRight size={14} />
            </PagBtn>
          </div>
        </div>
      )}
    </div>
  )
}

function PagBtn({ onClick, disabled, children }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        width: '32px', height: '32px', borderRadius: '8px',
        border: '1px solid #e4e8ee', background: '#fff',
        color: '#3c4658', cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.4 : 1,
        transition: 'background .14s',
      }}
      onMouseEnter={e => !disabled && (e.currentTarget.style.background = '#f7f9fb')}
      onMouseLeave={e => (e.currentTarget.style.background = '#fff')}
    >
      {children}
    </button>
  )
}
