import { Box, Button, CssBaseline, ThemeProvider, Typography } from '@mui/material'
import { useEffect, useMemo } from 'react'
import { useRouteError, Link as RouterLink, isRouteErrorResponse, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import QuickPollLogo, { ErrorBars } from '../components/QuickPollLogo'
import { track } from '../utils/analytics'
import { Add } from '@mui/icons-material'
import { buildTheme } from '../utils/theme'

function getErrorInfo (error, t) {
  if (isRouteErrorResponse(error)) {
    const status = error.status
    const message = status === 404 ? t('errors.not-found') : error.statusText || t('errors.17')
    return { status, message }
  }
  const code = error?.code
  const message = (code !== undefined && t(`errors.${code}`) !== `errors.${code}`)
    ? t(`errors.${code}`)
    : error?.message || t('errors.17')
  return { status: null, message }
}

export default function Error () {
  const { t } = useTranslation()
  const error = useRouteError()
  const { lang } = useParams()
  const theme = useMemo(() => {
    // localStorage read is intentional: i18n/ColorModeContext not available in error boundary scope
    const saved = localStorage.getItem('colorMode')
    const mode = saved || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    return buildTheme(mode)
  }, [])
  const { status, message } = getErrorInfo(error, t)
  const isNotFound = error?.code === 15

  useEffect(() => {
    document.title = 'Error'
    track('error', { message, url: window.location.pathname })
  // eslint-disable-next-line react-hooks/exhaustive-deps -- intentionally runs once on mount; message is stable at render time
  }, [])

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box component='main' display='flex' flexDirection='column' justifyContent='center' alignItems='center' minHeight='100dvh' gap={2} p={3} role='alert' sx={{ position: 'relative', overflow: 'hidden' }}>
        {status && (
          <Typography
            aria-hidden
            sx={{
              position: 'absolute',
              fontSize: 'clamp(160px, 40vw, 320px)',
              fontWeight: 900,
              letterSpacing: -8,
              color: 'primary.main',
              opacity: 0.06,
              userSelect: 'none',
              lineHeight: 1,
              pointerEvents: 'none'
            }}
          >
            {status}
          </Typography>
        )}
        {isNotFound
          ? <ErrorBars size='lg' />
          : status ? <QuickPollLogo size='lg' /> : <ErrorBars size='lg' />}
        <Typography
          sx={{ ':first-letter': { textTransform: 'uppercase' }, mt: 1 }}
          color={status ? 'primary' : 'error'} textAlign='center' variant='h5' fontWeight={700}
        >
          {message}
        </Typography>
        <Typography variant='body2' color='text.secondary' textAlign='center'>
          {isNotFound ? t('error.pollNotFoundHint') : t('error.tryAgain')}
        </Typography>
        <Box display='flex' gap={1}>
          {isNotFound && (
            <Button variant='contained' startIcon={<Add />} component={RouterLink} to={`/${lang || 'en'}/create`}>
              {t('error.createNew')}
            </Button>
          )}
          <Button variant='outlined' color='inherit' component={RouterLink} to={`/${lang || 'en'}`}>
            {t('error.goHome')}
          </Button>
        </Box>
      </Box>
    </ThemeProvider>
  )
}
