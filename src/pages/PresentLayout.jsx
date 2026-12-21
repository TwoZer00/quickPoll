import { CssBaseline, ThemeProvider } from '@mui/material'
import { Suspense, useEffect, useMemo, useState } from 'react'
import { Outlet, useSearchParams } from 'react-router-dom'
import useColorMode, { ColorModeProvider } from '../hook/useColorMode'
import { buildTheme } from '../utils/theme'
import { supabase } from '../supabase/init'

const VALID_THEMES = ['light', 'dark']

function PresentLayoutInner () {
  const { mode: systemMode } = useColorMode()
  const [searchParams] = useSearchParams()
  const paramTheme = searchParams.get('theme')
  const mode = VALID_THEMES.includes(paramTheme) ? paramTheme : systemMode
  const theme = useMemo(() => buildTheme(mode), [mode])
  const [authReady, setAuthReady] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        supabase.auth.signInAnonymously().then(() => setAuthReady(true))
      } else {
        setAuthReady(true)
      }
    })
  }, [])

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Suspense fallback={null}>
        {authReady && <Outlet />}
      </Suspense>
    </ThemeProvider>
  )
}

export default function PresentLayout () {
  useEffect(() => {
    document.querySelector('meta[name="robots"]')?.setAttribute('content', 'noindex, nofollow')
    return () => document.querySelector('meta[name="robots"]')?.setAttribute('content', 'index, follow')
  }, [])
  return (
    <ColorModeProvider>
      <PresentLayoutInner />
    </ColorModeProvider>
  )
}
