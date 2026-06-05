import { getStatusConfig } from '@/utils/statusConfig'
import {
  STATUS_ADMIN,
  STATUS_TUGAS,
  STATUS_AKUN,
} from '@/utils/statusConfig'

// GATK badge styles: dot + pill shape matching design system
const VARIANT_STYLE = {
  warning:     { background: '#fcefcf', color: '#b45309', border: '1px solid #f3dca0' },
  success:     { background: '#dcf3e3', color: '#15803d', border: '1px solid #b7e3c4' },
  destructive: { background: '#fce4df', color: '#c0341b', border: '1px solid #f4c2b8' },
  info:        { background: '#dceefb', color: '#1d6fb8', border: '1px solid #b3ddf5' },
  secondary:   { background: '#eef1f6', color: '#3c4658', border: '1px solid #dfe4ec' },
}

const typeMap = {
  admin: STATUS_ADMIN,
  tugas: STATUS_TUGAS,
  akun:  STATUS_AKUN,
}

/**
 * StatusBadge — pill badge with dot indicator, matching GATK design.
 * type: 'admin' | 'tugas' | 'akun'
 * value: status enum string
 */
export function StatusBadge({ type, value }) {
  const statusMap = typeMap[type]
  if (!statusMap) return <span style={{ fontSize: '11.5px', color: '#6b7689' }}>{value}</span>

  const config = getStatusConfig(statusMap, value)
  const style = VARIANT_STYLE[config.variant] ?? VARIANT_STYLE.secondary

  return (
    <span style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '6px',
      height: '23px',
      padding: '0 9px',
      borderRadius: '999px',
      fontSize: '11.5px',
      fontWeight: 600,
      lineHeight: 1,
      whiteSpace: 'nowrap',
      ...style,
    }}>
      <span style={{
        width: '6px', height: '6px', borderRadius: '999px',
        background: 'currentColor', opacity: 0.9,
        flexShrink: 0,
      }} />
      {config.label}
    </span>
  )
}
