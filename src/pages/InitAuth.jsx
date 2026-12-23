import { Alert, Box, Button, CssBaseline, Dialog, DialogTitle, Divider, Link as MuiLink, List, Slide, Snackbar, ThemeProvider, Typography } from '@mui/material'
import { Link, Outlet, useNavigate, useNavigation, useParams } from 'react-router-dom'
import React, { Suspense, useMemo, useState } from 'react'
import Menu, { PollListItem } from '../components/Menu'
import QuickPollLogo from '../components/QuickPollLogo'
import SkipLink from '../components/SkipLink'
import { PropTypes } from 'prop-types'
import { useTranslation } from 'react-i18next'
import useInitAuth from '../hook/useInitAuth'
import useColorMode, { ColorModeProvider } from '../hook/useColorMode'
import useServiceStatus from '../hook/useServiceStatus'
import useMessageSnackbar from '../hook/useMessageSnackbar'
import useInstallBanner from '../hook/useInstallBanner'
import { getLastPolls } from '../utils/storage'
import { buildTheme } from '../utils/theme'

export default function InitAuth () {
  return (
    <ColorModeProvider>
      <InitAuthInner />
    </ColorModeProvider>
  )
}

function InitAuthInner () {
  const { t } = useTranslation()
  const { lang } = useParams()
  const { mode } = useColorMode()
  const theme = useMemo(() => buildTheme(mode), [mode])
  const [openModal, setOpenModal] = useState(false)
  const { open, message, setMessage, handleClose } = useMessageSnackbar()
  const { showInstall, dismiss, installAndDismiss } = useInstallBanner()
  const { authReady, onAnimationEnd } = useInitAuth()
  const navigation = useNavigation()
  const isLoading = navigation.state === 'loading'

  return (
    <>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {!authReady
          ? (
            <Box sx={{ display: 'flex', width: '100dvw', height: '100dvh', alignItems: 'center', justifyContent: 'center', bgcolor: 'background.default' }}>
              <QuickPollLogo size='lg' loading onAnimationEnd={onAnimationEnd} />
            </Box>
            )
          : (
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                flex: 'none',
                width: '100dvw',
                maxWidth: '100dvw',
                height: '100dvh',
                maxHeight: '100dvh',
                bgcolor: 'background.default',
                overflow: 'hidden'
              }}
            >
              <SkipLink />
              <Menu openModal={setOpenModal} />
              <StatusBanner />
              {isLoading
                ? <Box flex={1} display='flex' alignItems='center' justifyContent='center'><QuickPollLogo size='lg' spinner /></Box>
                : (
                  <Suspense fallback={<Box flex={1} />}>
                    <Box id='main-content' sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflowY: 'auto' }}>
                      <Outlet context={{ setMessage, setOpenModal }} />
                    </Box>
                  </Suspense>
                  )}
              <Box component='footer' sx={{ py: 1.5, px: 2, textAlign: 'center' }}>
                <Typography variant='caption' color='text.secondary'>
                  {t('footer.madeBy')} <MuiLink color='inherit' fontWeight={600} target='_blank' rel='noreferrer' href='https://twozer00.dev'>twozer00</MuiLink>
                  {' · '}
                  <MuiLink component={Link} to={`/${lang}/privacy`} color='inherit' underline='hover'>{t('privacy.pageTitle')}</MuiLink>
                  {' · '}
                  <MuiLink component={Link} to={`/${lang}/terms`} color='inherit' underline='hover'>{t('terms.pageTitle')}</MuiLink>
                </Typography>
              </Box>
            </Box>
            )}
        <LastPollsListModal open={openModal} onClose={() => setOpenModal(false)} />
        <Snackbar
          open={open}
          TransitionComponent={SlideTransition}
          autoHideDuration={3000}
          onClose={handleClose}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        >
          <Alert
            onClose={handleClose}
            severity={message?.severity || 'info'}
            variant='filled'
            sx={{
              width: '100%',
              borderRadius: 3,
              backdropFilter: 'blur(8px)',
              boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
              '& .MuiAlert-message': { ':first-letter': { textTransform: 'uppercase' } }
            }}
          >
            {message?.message}
          </Alert>
        </Snackbar>
        <Snackbar
          open={showInstall}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
          TransitionComponent={SlideTransition}
        >
          <Alert
            severity='info'
            variant='filled'
            onClose={dismiss}
            action={
              <Button color='inherit' size='small' fontWeight={600} onClick={installAndDismiss}>
                {t('nav.installApp')}
              </Button>
            }
            sx={{ borderRadius: 3, boxShadow: '0 8px 32px rgba(0,0,0,0.15)' }}
          >
            {t('pwa.installPrompt')}
          </Alert>
        </Snackbar>
      </ThemeProvider>
    </>
  )
}

function StatusBanner () {
  const { t } = useTranslation()
  const status = useServiceStatus()
  if (status !== 'down') return null
  return (
    <Box role='alert' aria-live='assertive' sx={{ bgcolor: 'error.main', px: 2, py: 0.75, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
      <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#fff', flexShrink: 0 }} />
      <Typography variant='caption' sx={{ color: '#fff', fontWeight: 500 }}>
        {t('status.banner')}
      </Typography>
    </Box>
  )
}

function SlideTransition (props) {
  return <Slide {...props} direction='up' />
}
// SlideTransition spreads all MUI Slide props — PropTypes intentionally omitted (internal helper)

const LastPollsListModal = ({ onClose, open }) => {
  const { t } = useTranslation()
  const { lang } = useParams()
  const navigate = useNavigate()
  const polls = open ? getLastPolls() : []

  return (
    <Dialog onClose={onClose} open={open} TransitionComponent={Transition}>
      <DialogTitle fontWeight={700}>{t('nav.lastPolls')}</DialogTitle>
      <Divider />
      <List sx={{ pt: 0, minWidth: 280 }}>
        {polls.map((poll) => (
          <PollListItem key={poll.id} poll={poll} onClick={() => { navigate('/' + lang + '/' + (poll.isQuizSession ? 'quiz' : 'poll') + '/' + poll.id); onClose() }} />
        ))}
      </List>
    </Dialog>
  )
}

LastPollsListModal.propTypes = {
  onClose: PropTypes.func.isRequired,
  open: PropTypes.bool.isRequired
}

const Transition = React.forwardRef(function Transition (props, ref) {
  return <Slide direction='up' ref={ref} {...props} />
})
