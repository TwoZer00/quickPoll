import { createTheme, CssBaseline, responsiveFontSizes, ThemeProvider } from '@mui/material'
import { Suspense, useMemo } from 'react'
import { Outlet, useSearchParams } from 'react-router-dom'
import { indigo } from '@mui/material/colors'
import { ColorModeProvider } from '../hook/useColorMode'
import useColorMode from '../hook/useColorMode'

const VALID_THEMES = ['light', 'dark']

function buildTheme (mode) {
  const dark = mode === 'dark'
  return responsiveFontSizes(createTheme({
    palette: {
      mode,
      primary: { main: indigo[600] },
      background: { default: dark ? '#0a0a0a' : '#f5f5f5', paper: dark ? '#111111' : '#ffffff' }
    },
    shape: { borderRadius: 8 },
    typography: { fontFamily: '"Inter", "Roboto", sans-serif' }
  }))
}

function PresentLayoutInner () {
  const { mode: systemMode } = useColorMode()
  const [searchParams] = useSearchParams()
  const paramTheme = searchParams.get('theme')
  const mode = VALID_THEMES.includes(paramTheme) ? paramTheme : systemMode
  const theme = useMemo(() => buildTheme(mode), [mode])
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Suspense fallback={null}>
        <Outlet />
      </Suspense>
    </ThemeProvider>
  )
}

export default function PresentLayout () {
  return (
    <ColorModeProvider>
      <PresentLayoutInner />
    </ColorModeProvider>
  )
}
