import { cn } from '@/lib/utils'
import {
  STATUS_ADMIN,
  STATUS_TUGAS,
  STATUS_AKUN,
  getStatusConfig,
} from '@/utils/statusConfig'

const variantClasses = {
  warning:     'bg-amber-100 text-amber-800 border-amber-200',
  success:     'bg-green-100 text-green-800 border-green-200',
  destructive: 'bg-red-100   text-red-800   border-red-200',
  info:        'bg-blue-100  text-blue-800  border-blue-200',
  secondary:   'bg-gray-100  text-gray-700  border-gray-200',
}

const typeMap = {
  admin: STATUS_ADMIN,
  tugas: STATUS_TUGAS,
  akun:  STATUS_AKUN,
}

/**
 * Centralized status badge — only place in the codebase where status colors are defined.
 *
 * Usage:
 *   <StatusBadge type="admin" value="MENUNGGU_ADMIN" />
 *   <StatusBadge type="tugas" value="SEDANG_DIANTAR" />
 *   <StatusBadge type="akun"  value="AKTIF" />
 */
export function StatusBadge({ type, value, className }) {
  const statusMap = typeMap[type]
  if (!statusMap) return <span className="text-xs text-muted-foreground">{value}</span>

  const config = getStatusConfig(statusMap, value)

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
        variantClasses[config.variant] ?? variantClasses.secondary,
        className
      )}
    >
      {config.label}
    </span>
  )
}
