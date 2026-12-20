import { createTheme, responsiveFontSizes } from '@mui/material'
import { indigo } from '@mui/material/colors'

export function buildTheme (mode) {
  const dark = mode === 'dark'
  return responsiveFontSizes(createTheme({
    palette: {
      mode,
      primary: { main: indigo[600] },
      secondary: { main: indigo[400] },
      background: { default: dark ? '#0a0a0a' : '#f5f5f5', paper: dark ? '#111111' : '#ffffff' }
    },
    shape: { borderRadius: 8 },
    typography: {
      fontFamily: '"Inter", "Roboto", sans-serif',
      h2: { fontWeight: 700, letterSpacing: -1 },
      h4: { fontWeight: 600, letterSpacing: -0.5 },
      h5: { fontWeight: 600 },
      button: { fontWeight: 500 }
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: { textTransform: 'none', fontWeight: 500, borderRadius: 6, boxShadow: 'none', '&:hover': { boxShadow: 'none' } }
        }
      },
      MuiPaper: {
        styleOverrides: {
          root: { backgroundImage: 'none' },
          rounded: { borderRadius: 8 }
        }
      },
      MuiDialog: {
        styleOverrides: {
          paper: { borderRadius: 10, backgroundImage: 'none' }
        }
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: { borderRadius: 6 }
        }
      },
      MuiChip: {
        styleOverrides: {
          root: { fontWeight: 500, borderRadius: 6 }
        }
      },
      MuiLinearProgress: {
        styleOverrides: { root: { borderRadius: 0 } }
      },
      MuiCssBaseline: {
        styleOverrides: {
          '*': {
            scrollbarWidth: 'thin',
            scrollbarColor: `${dark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)'} transparent`
          },
          '*::-webkit-scrollbar': { width: 6, height: 6 },
          '*::-webkit-scrollbar-track': { background: 'transparent' },
          '*::-webkit-scrollbar-thumb': {
            background: dark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.15)',
            borderRadius: 99,
            '&:hover': { background: dark ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.28)' }
          }
        }
      }
    }
  }))
}
