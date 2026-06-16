import { useEffect } from 'react'
import { usePageTitle } from '@/contexts/PageTitleContext'

/**
 * PageHeader — sets page title + subtitle in the topbar via context.
 * Renders only the action slot (buttons, etc.) inside the content area.
 */
export function PageHeader({ title, subtitle, action }) {
  const { setState } = usePageTitle()

  useEffect(() => {
    setState({ title: title ?? '', subtitle: subtitle ?? '' })
    return () => setState({ title: '', subtitle: '' })
  }, [title, subtitle])

  if (!action) return null

  return (
    <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '22px' }}>
      <div style={{ display: 'flex', gap: '10px' }}>
        {action}
      </div>
    </div>
  )
}
