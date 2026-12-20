import { useRef, useState } from 'react'
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, IconButton, ListItemIcon, ListItemText, Menu, MenuItem, TextField, ToggleButton, ToggleButtonGroup } from '@mui/material'
import { DonutLarge, BarChart as BarChartIcon, Share, ContentCopy, Download, Code, QrCode, DarkMode, LightMode, Slideshow } from '@mui/icons-material'
import { QRCodeCanvas } from 'qrcode.react'
import { PropTypes } from 'prop-types'
import { useTranslation } from 'react-i18next'
import { exportCSV, exportWordCloudCSV, exportRatingCSV, exportRankingCSV } from '../../utils/export'
import { track } from '../../utils/analytics'

const XIcon = () => (
  <svg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 24 24' fill='currentColor'>
    <path d='M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z' />
  </svg>
)

const WhatsAppIcon = () => (
  <svg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 24 24' fill='currentColor'>
    <path d='M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z' />
  </svg>
)

const COPY_OPTIONS_MC = [
  { labelKey: 'share.copyLink', param: null, icon: <ContentCopy fontSize='small' /> },
  { labelKey: 'share.copyBars', param: 'bars', icon: <BarChartIcon fontSize='small' /> },
  { labelKey: 'share.copyPie', param: 'pie', icon: <DonutLarge fontSize='small' /> }
]

const COPY_OPTIONS_WC = [
  { labelKey: 'share.copyLink', param: null, icon: <ContentCopy fontSize='small' /> }
]

const ShareMenu = ({ setMessage, poll, options, voteCounts, responses = [], ratingResponses = [], rankingResponses = [] }) => {
  const { t } = useTranslation()
  const [anchorEl, setAnchorEl] = useState(null)
  const isWordCloud = poll.pollType === 'word_cloud'
  const isRating = poll.pollType === 'rating'
  const isRanking = poll.pollType === 'ranking'
  const COPY_OPTIONS = (isWordCloud || isRating || isRanking) ? COPY_OPTIONS_WC : COPY_OPTIONS_MC
  const dataReady = isWordCloud
    ? responses.length > 0
    : isRating
      ? ratingResponses.length > 0
      : isRanking
        ? rankingResponses.length > 0
        : Object.keys(voteCounts).length === options.length && Object.values(voteCounts).reduce((a, b) => a + b, 0) > 0

  const getUrl = (param) => {
    const url = new URL(window.location.href)
    url.search = ''
    if (param) url.searchParams.set('resultsOnly', param)
    return url.toString()
  }

  const handleCopy = (param) => {
    navigator.clipboard.writeText(getUrl(param)).then(() => setMessage({ message: t('share.copied') }))
    track('poll_shared', { method: param ? `copy_${param}` : 'copy_link' })
    setAnchorEl(null)
  }

  const [embedOpen, setEmbedOpen] = useState(false)
  const [qrOpen, setQrOpen] = useState(false)
  const qrRef = useRef(null)

  const handleDownloadQR = () => {
    const canvas = qrRef.current?.querySelector('canvas')
    if (!canvas) return
    const a = document.createElement('a')
    a.href = canvas.toDataURL('image/png')
    a.download = `quickpoll-${poll.id}.png`
    a.click()
  }
  const embedCode = (theme) => `<iframe src="${window.location.origin}/embed/${poll.id}${theme !== 'auto' ? `?theme=${theme}` : ''}" width="100%" height="420" frameborder="0" style="border:none;border-radius:8px" sandbox="allow-scripts allow-same-origin allow-forms"></iframe>`

  const [embedTheme, setEmbedTheme] = useState('auto')

  const handleCopyEmbed = () => {
    navigator.clipboard.writeText(embedCode(embedTheme)).then(() => setMessage({ message: t('share.copiedEmbed') }))
    setEmbedOpen(false)
  }

  const handleSocial = (platform) => {
    const url = getUrl()
    const text = t('share.voteText')
    const links = {
      x: `https://x.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
      whatsapp: `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`
    }
    window.open(links[platform], '_blank', 'noopener,noreferrer')
    track('poll_shared', { method: platform })
    setAnchorEl(null)
  }

  return (
    <Box display='flex' gap={0.5}>
      <IconButton aria-label='Share poll' onClick={(e) => setAnchorEl(e.currentTarget)} sx={{ minWidth: 48, minHeight: 48 }}>
        <Share fontSize='inherit' />
      </IconButton>
      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)} slotProps={{ paper: { sx: { borderRadius: 3 } } }}>
        {dataReady && (
          <MenuItem
            onClick={() => {
              if (isWordCloud) exportWordCloudCSV(poll?.title || 'poll', responses)
              else if (isRating) exportRatingCSV(poll?.title || 'poll', ratingResponses, poll.ratingScale ?? 5)
              else if (isRanking) exportRankingCSV(poll?.title || 'poll', options, rankingResponses)
              else exportCSV(poll?.title || 'poll', options, voteCounts)
              track('csv_exported')
              setAnchorEl(null)
            }} sx={{ borderRadius: 2, mx: 0.5 }}
          >
            <ListItemIcon><Download fontSize='small' /></ListItemIcon>
            <ListItemText>{t('share.downloadCSV')}</ListItemText>
          </MenuItem>
        )}
        {dataReady && <Divider />}
        {COPY_OPTIONS.map(({ labelKey, param, icon }) => (
          <MenuItem key={labelKey} onClick={() => handleCopy(param)} sx={{ borderRadius: 2, mx: 0.5 }}>
            <ListItemIcon>{icon}</ListItemIcon>
            <ListItemText>{t(labelKey)}</ListItemText>
          </MenuItem>
        ))}
        <Divider />
        <MenuItem onClick={() => handleSocial('x')} sx={{ borderRadius: 2, mx: 0.5 }}>
          <ListItemIcon><XIcon /></ListItemIcon>
          <ListItemText>{t('share.shareX')}</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => handleSocial('whatsapp')} sx={{ borderRadius: 2, mx: 0.5 }}>
          <ListItemIcon><WhatsAppIcon /></ListItemIcon>
          <ListItemText>{t('share.shareWhatsApp')}</ListItemText>
        </MenuItem>
        <Divider />
        <MenuItem onClick={() => { window.open(`${window.location.origin}/present/${poll.id}`, '_blank', 'noopener,noreferrer'); setAnchorEl(null) }} sx={{ borderRadius: 2, mx: 0.5 }}>
          <ListItemIcon><Slideshow fontSize='small' /></ListItemIcon>
          <ListItemText>{t('share.presentMode')}</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => { setQrOpen(true); setAnchorEl(null) }} sx={{ borderRadius: 2, mx: 0.5 }}>
          <ListItemIcon><QrCode fontSize='small' /></ListItemIcon>
          <ListItemText>{t('share.qrCode')}</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => { setEmbedOpen(true); setAnchorEl(null) }} sx={{ borderRadius: 2, mx: 0.5 }}>
          <ListItemIcon><Code fontSize='small' /></ListItemIcon>
          <ListItemText>{t('share.embedPoll')}</ListItemText>
        </MenuItem>
      </Menu>
      <Dialog open={qrOpen} onClose={() => setQrOpen(false)} maxWidth='xs' fullWidth>
        <DialogTitle>{t('share.qrCode')}</DialogTitle>
        <DialogContent sx={{ display: 'flex', justifyContent: 'center', pb: 1 }}>
          <Box ref={qrRef} sx={{ p: 2, bgcolor: '#fff', borderRadius: 2, display: 'inline-flex' }}>
            <QRCodeCanvas value={getUrl()} size={200} />
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={handleDownloadQR} variant='outlined' startIcon={<Download />}>{t('share.downloadQR')}</Button>
        </DialogActions>
      </Dialog>
      <Dialog open={embedOpen} onClose={() => setEmbedOpen(false)} fullWidth maxWidth='sm'>
        <DialogTitle>{t('share.embedPoll')}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            <ToggleButtonGroup value={embedTheme} exclusive onChange={(_, v) => v && setEmbedTheme(v)} size='small'>
              <ToggleButton value='auto' sx={{ px: 1.5, fontSize: '0.75rem' }}>Auto</ToggleButton>
              <ToggleButton value='light'><LightMode fontSize='small' /></ToggleButton>
              <ToggleButton value='dark'><DarkMode fontSize='small' /></ToggleButton>
            </ToggleButtonGroup>
          </Box>
          <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, overflow: 'hidden', height: 320 }}>
            <iframe src={`${window.location.origin}/embed/${poll.id}${embedTheme !== 'auto' ? `?theme=${embedTheme}` : ''}`} width='100%' height='100%' frameBorder='0' style={{ display: 'block' }} sandbox='allow-scripts allow-same-origin allow-forms' />
          </Box>
          <Box sx={{ position: 'relative' }}>
            <TextField fullWidth multiline rows={3} value={embedCode(embedTheme)} slotProps={{ input: { readOnly: true, sx: { fontFamily: 'monospace', fontSize: '0.75rem', pr: 5 } } }} />
            <IconButton onClick={handleCopyEmbed} size='small' sx={{ position: 'absolute', top: 6, right: 6 }}>
              <ContentCopy fontSize='small' />
            </IconButton>
          </Box>
        </DialogContent>
      </Dialog>
    </Box>
  )
}

ShareMenu.propTypes = {
  setMessage: PropTypes.func.isRequired,
  poll: PropTypes.object.isRequired,
  options: PropTypes.array.isRequired,
  voteCounts: PropTypes.object.isRequired,
  responses: PropTypes.array,
  ratingResponses: PropTypes.array,
  rankingResponses: PropTypes.array
}

export default ShareMenu
