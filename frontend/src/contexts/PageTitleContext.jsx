import { createContext, useContext, useState } from 'react'

const PageTitleContext = createContext({ state: { title: '', subtitle: '' }, setState: () => {} })

export function PageTitleProvider({ children }) {
  const [state, setState] = useState({ title: '', subtitle: '' })
  return (
    <PageTitleContext.Provider value={{ state, setState }}>
      {children}
    </PageTitleContext.Provider>
  )
}

export function usePageTitle() {
  return useContext(PageTitleContext)
}
