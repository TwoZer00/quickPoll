import { CssBaseline, ThemeProvider } from '@mui/material'
import { Suspense, useEffect, useMemo } from 'react'
import { Outlet, useSearchParams } from 'react-router-dom'
import useColorMode, { ColorModeProvider } from '../hook/useColorMode'
import { buildTheme } from '../utils/theme'
import useIsolatedAuth from '../hook/useIsolatedAuth'

const VALID_THEMES = ['light', 'dark']

export function IsolatedLayoutInner () {
  const { mode: systemMode } = useColorMode()
  const [searchParams] = useSearchParams()
  const paramTheme = searchParams.get('theme')
  const mode = VALID_THEMES.includes(paramTheme) ? paramTheme : systemMode
  const theme = useMemo(() => buildTheme(mode), [mode])
  const { authReady } = useIsolatedAuth()

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Suspense fallback={null}>
        {authReady && <Outlet />}
      </Suspense>
    </ThemeProvider>
  )
}

export default function EmbedLayout () {
  useEffect(() => {
    document.querySelector('meta[name="robots"]')?.setAttribute('content', 'noindex, nofollow')
    return () => document.querySelector('meta[name="robots"]')?.setAttribute('content', 'index, follow')
  }, [])
  return (
    <ColorModeProvider>
      <IsolatedLayoutInner />
    </ColorModeProvider>
  )
}
