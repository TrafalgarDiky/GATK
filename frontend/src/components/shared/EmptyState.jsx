import { Inbox } from 'lucide-react'

/**
 * EmptyState — matches GATK prototype exactly.
 * 54×54 square box (radius 14px, surface-2 bg, line border),
 * 24px icon, title 14.5px/700, description 13px, max-width 320px.
 */
export function EmptyState({ title, description, action, icon: Icon = Inbox }) {
  return (
    <div style={{ textAlign: 'center', padding: '56px 20px' }}>
      <div style={{
        width: '54px', height: '54px', borderRadius: '14px',
        background: '#f7f9fb', border: '1px solid #e4e8ee',
        display: 'grid', placeItems: 'center',
        margin: '0 auto 14px',
        color: '#98a2b3',
      }}>
        <Icon size={24} />
      </div>
      <h4 style={{ margin: '0 0 4px', fontSize: '14.5px', fontWeight: 700, color: '#0e1726' }}>
        {title}
      </h4>
      {description && (
        <p style={{ margin: 0, color: '#6b7689', fontSize: '13px', maxWidth: '320px', marginInline: 'auto' }}>
          {description}
        </p>
      )}
      {action && <div style={{ marginTop: '16px' }}>{action}</div>}
    </div>
  )
}
