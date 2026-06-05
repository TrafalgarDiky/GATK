/**
 * PageHeader — top section of every protected page.
 * Matches GATK design: large extrabold title + muted subtitle + right-side action.
 */
export function PageHeader({ title, subtitle, action }) {
  return (
    <div
      style={{
        display: 'flex', alignItems: 'flex-start', gap: '18px', marginBottom: '22px',
      }}
    >
      <div style={{ minWidth: 0 }}>
        <h1
          style={{
            margin: 0,
            fontSize: '23px',
            fontWeight: 800,
            letterSpacing: '-0.02em',
            color: '#0e1726',
            lineHeight: 1.2,
          }}
        >
          {title}
        </h1>
        {subtitle && (
          <p style={{ margin: '4px 0 0', fontSize: '13.5px', color: '#6b7689' }}>
            {subtitle}
          </p>
        )}
      </div>
      {action && (
        <div style={{ marginLeft: 'auto', display: 'flex', gap: '10px', flexShrink: 0 }}>
          {action}
        </div>
      )}
    </div>
  )
}
