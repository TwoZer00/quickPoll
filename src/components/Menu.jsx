import { AppBar, Box, Button, Chip, Collapse, Divider, Drawer, IconButton, List, ListItemButton, ListItemIcon, ListItemText, Menu as MuiMenu, MenuItem, Toolbar, Typography } from '@mui/material'
import { Add, CheckCircle, Close, DarkMode, ExpandLess, ExpandMore, History, Home as HomeIcon, Language, LightMode, Menu as MenuIcon, Webhook } from '@mui/icons-material'
import QuickPollLogo from './QuickPollLogo'
import US from 'country-flag-icons/react/3x2/US'
import MX from 'country-flag-icons/react/3x2/MX'
import { useState, useMemo } from 'react'
import { Link, useNavigate, useLocation, useParams } from 'react-router-dom'
import { PropTypes } from 'prop-types'
import { useTranslation } from 'react-i18next'
import { isPollClosed } from '../utils/utils'
import { getLastPolls } from '../utils/storage'
import { timeAgo, formatTimeRemaining } from '../utils/time'
import useColorMode from '../hook/useColorMode'

const LANGUAGES = [
  { code: 'en', label: 'English', Flag: US },
  { code: 'es', label: 'Español', Flag: MX }
]

const flagSx = { width: 20, height: 'auto', borderRadius: '2px', flexShrink: 0 }

export default function Menu ({ openModal }) {
  const { t, i18n } = useTranslation()
  const { lang } = useParams()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const lastPolls = useMemo(() => getLastPolls(), [location.pathname]) // eslint-disable-line react-hooks/exhaustive-deps -- location.pathname used as cache-bust key; getLastPolls reads localStorage
  const hasLastPolls = lastPolls.length > 0
  const isCreate = location.pathname === `/${lang}/create`
  const { mode, toggle } = useColorMode()
  const [langAnchor, setLangAnchor] = useState(null)
  const currentLang = LANGUAGES.find(l => i18n.language?.startsWith(l.code)) || LANGUAGES[0]
  const changeLang = (code) => {
    i18n.changeLanguage(code)
    const newPath = location.pathname.replace(/^\/[a-z]{2}/, '/' + code)
    navigate(newPath, { replace: true })
    setLangAnchor(null)
  }

  return (
    <>
      <AppBar position='sticky' elevation={0} sx={{ bgcolor: 'background.paper', borderBottom: '1px solid', borderColor: 'divider', color: 'text.primary' }}>
        <Toolbar sx={{ gap: 1, minHeight: { xs: 56, sm: 52 }, px: { xs: 2, sm: 3 } }}>
          <Box component={Link} to={`/${lang}`} sx={{ display: 'flex', alignItems: 'center', textDecoration: 'none', flexGrow: 1 }}>
            <QuickPollLogo />
          </Box>
          <Box sx={{ display: { xs: 'none', sm: 'flex' }, gap: 1, alignItems: 'center' }}>
            {hasLastPolls && (
              <Button
                size='small' startIcon={<History fontSize='small' />}
                onClick={() => openModal(true)}
                sx={{ color: 'text.secondary', fontWeight: 500 }}
              >
                {t('nav.lastPolls')}
              </Button>
            )}
            {!isCreate && (
              <Button
                size='small' variant='contained' startIcon={<Add fontSize='small' />}
                onClick={() => navigate(`/${lang}/create`)}
              >
                {t('nav.createPoll')}
              </Button>
            )}
            <Button size='small' onClick={(e) => setLangAnchor(e.currentTarget)} aria-label={t('nav.languageSelector', { lang: currentLang.label })} endIcon={<ExpandMore fontSize='small' />} sx={{ color: 'text.secondary', fontWeight: 500, gap: 0.5 }}>
              <currentLang.Flag aria-hidden='true' style={flagSx} />
              {currentLang.code.toUpperCase()}
            </Button>
            <MuiMenu anchorEl={langAnchor} open={Boolean(langAnchor)} onClose={() => setLangAnchor(null)} slotProps={{ paper: { sx: { borderRadius: 3, minWidth: 140 } } }}>
              {LANGUAGES.map(l => (
                <MenuItem key={l.code} onClick={() => changeLang(l.code)} selected={currentLang.code === l.code} sx={{ borderRadius: 2, mx: 0.5, gap: 1 }}>
                  <l.Flag aria-hidden='true' style={flagSx} />
                  <Typography variant='body2'>{l.label}</Typography>
                </MenuItem>
              ))}
            </MuiMenu>
            <IconButton aria-label='Toggle dark mode' onClick={toggle} sx={{ color: 'text.secondary' }} size='small'>
              {mode === 'dark' ? <LightMode fontSize='small' /> : <DarkMode fontSize='small' />}
            </IconButton>
          </Box>
          <IconButton aria-label='Open navigation menu' onClick={() => setDrawerOpen(true)} sx={{ display: { sm: 'none' }, color: 'text.secondary' }}>
            <MenuIcon />
          </IconButton>
        </Toolbar>
      </AppBar>
      <Drawer anchor='right' open={drawerOpen} onClose={() => setDrawerOpen(false)} keepMounted PaperProps={{ sx: { minWidth: 280, maxWidth: '80vw' } }}>
        <Toolbar sx={{ justifyContent: 'space-between', minHeight: 56, px: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <QuickPollLogo size='sm' />
          </Box>
          <IconButton aria-label='Close menu' onClick={() => setDrawerOpen(false)} sx={{ minWidth: 48, minHeight: 48 }}>
            <Close />
          </IconButton>
        </Toolbar>
        <Divider />
        <List role='navigation' aria-label='Main navigation' sx={{ px: 1, py: 0.5 }}>
          <ListItemButton onClick={() => { navigate(`/${lang}`); setDrawerOpen(false) }} sx={{ borderRadius: 2, minHeight: 52, '&:active': { bgcolor: 'action.selected' } }}>
            <ListItemIcon sx={{ minWidth: 40 }}><HomeIcon /></ListItemIcon>
            <ListItemText primary={t('nav.home')} />
          </ListItemButton>
          {!isCreate && (
            <ListItemButton onClick={() => { navigate(`/${lang}/create`); setDrawerOpen(false) }} sx={{ borderRadius: 2, minHeight: 52, '&:active': { bgcolor: 'action.selected' } }}>
              <ListItemIcon sx={{ minWidth: 40 }}><Add /></ListItemIcon>
              <ListItemText primary={t('nav.createPoll')} />
            </ListItemButton>
          )}
          <ListItemButton onClick={() => { toggle(); setDrawerOpen(false) }} sx={{ borderRadius: 2, minHeight: 52, '&:active': { bgcolor: 'action.selected' } }}>
            <ListItemIcon sx={{ minWidth: 40 }}>{mode === 'dark' ? <LightMode /> : <DarkMode />}</ListItemIcon>
            <ListItemText primary={mode === 'dark' ? t('nav.lightMode') : t('nav.darkMode')} />
          </ListItemButton>
          <Divider sx={{ my: 0.5 }} />
          {LANGUAGES.map(l => (
            <ListItemButton key={l.code} onClick={() => { changeLang(l.code); setDrawerOpen(false) }} selected={currentLang.code === l.code} sx={{ borderRadius: 2, minHeight: 52, '&:active': { bgcolor: 'action.selected' } }}>
              <ListItemIcon sx={{ minWidth: 40 }}><Language /></ListItemIcon>
              <ListItemText primary={<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><l.Flag aria-hidden='true' style={flagSx} /><Typography variant='body2'>{l.label}</Typography></Box>} />
            </ListItemButton>
          ))}
          {hasLastPolls && (
            <>
              <Divider sx={{ my: 0.5 }} />
              <DrawerLastPolls onNavigate={() => setDrawerOpen(false)} />
            </>
          )}
        </List>
      </Drawer>
    </>
  )
}

function DrawerLastPolls ({ onNavigate }) {
  const { t } = useTranslation()
  const { lang } = useParams()
  const [expanded, setExpanded] = useState(false)
  const navigate = useNavigate()
  const polls = getLastPolls()

  return (
    <>
      <ListItemButton onClick={() => setExpanded(prev => !prev)} sx={{ borderRadius: 2, minHeight: 52, '&:active': { bgcolor: 'action.selected' } }}>
        <ListItemIcon sx={{ minWidth: 40 }}><History /></ListItemIcon>
        <ListItemText primary={t('nav.lastPolls')} />
        {expanded ? <ExpandLess /> : <ExpandMore />}
      </ListItemButton>
      <Collapse in={expanded}>
        <List disablePadding>
          {polls.map(poll => (
            <PollListItem key={poll.id} poll={poll} onClick={() => { navigate(`/${lang}/${poll.isQuizSession ? 'quiz' : 'poll'}/${poll.id}`); onNavigate() }} sx={{ pl: 3 }} />
          ))}
        </List>
      </Collapse>
    </>
  )
}

export function PollListItem ({ poll, onClick, sx }) {
  const { t } = useTranslation()
  const closed = isPollClosed(poll.createdAt, poll.durationMinutes, poll.closedAt ?? null)

  const remaining = formatTimeRemaining(poll, t)

  return (
    <ListItemButton onClick={onClick} sx={{ overflow: 'hidden', borderRadius: 2, minHeight: 52, '&:active': { bgcolor: 'action.selected' }, ...sx }}>
      <Box sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: closed ? 'text.disabled' : 'success.main', mr: 1.5, flexShrink: 0 }} role='img' aria-label={closed ? t('common.pollStatusClosed') : t('common.pollStatusOpen')} />
      <ListItemText
        sx={{ overflow: 'hidden' }}
        secondaryTypographyProps={{ component: 'span' }}
        primary={<Typography variant='body2' noWrap>{poll.title}</Typography>}
        secondary={
          <Box component='span' sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexWrap: 'wrap', mt: 0.25 }}>
            {!closed && remaining && (
              <Chip label={remaining} size='small' color='success' variant='outlined' sx={{ height: 18, fontSize: '0.65rem', '& .MuiChip-label': { px: 0.75 } }} />
            )}
            {closed && (
              <Typography variant='caption' color='text.disabled'>{t('poll.closed')}</Typography>
            )}
            {poll.voted && (
              <Chip icon={<CheckCircle sx={{ fontSize: '12px !important' }} />} label={t('time.voted')} size='small' color='primary' variant='outlined' sx={{ height: 18, fontSize: '0.65rem', '& .MuiChip-label': { px: 0.75 } }} />
            )}
            {poll.hasWebhook && (
              <Chip icon={<Webhook sx={{ fontSize: '12px !important' }} />} label='webhook' size='small' variant='outlined' sx={{ height: 18, fontSize: '0.65rem', '& .MuiChip-label': { px: 0.75 } }} />
            )}
            {!closed && !remaining && (
              <Typography variant='caption' color='text.secondary'>{timeAgo(poll.createdAt, t)}</Typography>
            )}
          </Box>
        }
      />
    </ListItemButton>
  )
}

Menu.propTypes = {
  openModal: PropTypes.func.isRequired
}

DrawerLastPolls.propTypes = {
  onNavigate: PropTypes.func.isRequired
}

PollListItem.propTypes = {
  poll: PropTypes.object.isRequired,
  onClick: PropTypes.func.isRequired,
  sx: PropTypes.object
}
