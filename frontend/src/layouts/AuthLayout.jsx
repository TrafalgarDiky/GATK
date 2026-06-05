/**
 * Simple centered-page wrapper for auth utility pages
 * (GantiPasswordPage, AkunMenungguPage, AkunDitolakPage).
 * Login / Register use AuthPage instead.
 */
export function AuthLayout({ children }) {
  return (
    <div style={{
      minHeight: '100vh', display: 'grid', placeItems: 'center',
      padding: '24px',
      background:
        `radial-gradient(760px 520px at 12% 0%, rgba(37,99,235,.07), transparent 60%),
         radial-gradient(760px 560px at 100% 100%, rgba(79,125,243,.05), transparent 55%),
         #ffffff`,
    }}>
      <div style={{ width: '100%', maxWidth: '440px' }}>
        {children}
      </div>
    </div>
  )
}
