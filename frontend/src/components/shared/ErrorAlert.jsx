import { AlertCircle } from 'lucide-react'

/**
 * ErrorAlert — displays API error messages.
 * message: main error text
 * details: optional array of { path, message } from Zod validation errors
 */
export function ErrorAlert({ message, details }) {
  if (!message) return null

  return (
    <div className="flex gap-3 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3">
      <AlertCircle size={16} className="text-destructive shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0">
        <p className="text-sm text-destructive font-medium">{message}</p>
        {details?.length > 0 && (
          <ul className="mt-1 space-y-0.5">
            {details.map((d, i) => (
              <li key={i} className="text-xs text-destructive/80">
                {d.path ? <span className="font-medium">{d.path}:</span> : null} {d.message}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
