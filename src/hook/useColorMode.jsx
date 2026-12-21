import { createContext, useContext, useMemo, useState } from 'react'
import PropTypes from 'prop-types'

const ColorModeContext = createContext()

// eslint-disable-next-line react-refresh/only-export-components -- hook and provider intentionally co-located
export function ColorModeProvider ({ children }) {
  const [mode, setMode] = useState(() => localStorage.getItem('colorMode') || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'))

  const toggle = () => setMode(prev => {
    const next = prev === 'light' ? 'dark' : 'light'
    localStorage.setItem('colorMode', next)
    return next
  })

  const value = useMemo(() => ({ mode, toggle }), [mode])
  return <ColorModeContext.Provider value={value}>{children}</ColorModeContext.Provider>
}

ColorModeProvider.propTypes = { children: PropTypes.node.isRequired }

// eslint-disable-next-line react-refresh/only-export-components -- hook and provider intentionally co-located
export default function useColorMode () {
  return useContext(ColorModeContext)
}
