export function AuthLayout({ children }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <span className="text-xl font-bold text-foreground tracking-tight">GATK</span>
          <p className="text-xs text-muted-foreground mt-0.5">Sistem Informasi Gudang ATK</p>
        </div>
        {children}
      </div>
    </div>
  )
}
