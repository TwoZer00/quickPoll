import { Box, Chip, IconButton, Stack, Tooltip, Typography } from '@mui/material'
import { Fullscreen, FullscreenExit, QrCode2 } from '@mui/icons-material'
import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import usePollClosed from '../../../hook/usePollClosed'
import useFullscreen from '../../../hook/useFullscreen'
import useTableChannel from '../../../hook/useTableChannel'
import { getRatingResponses } from '../../../supabase/utils'
import TimeRemain from '../TimeRemain'
import CollapsibleDescription from '../../CollapsibleDescription'
import DraggableQr from './DraggableQr'
import PropTypes from 'prop-types'

export default function PresentRating ({ data, id }) {
  const { t, i18n } = useTranslation()
  const [responses, setResponses] = useState([])
  const [duration, setDuration] = useState()
  const [closed, setClosed] = usePollClosed(id, data.closed)
  const { isFullscreen, toggle: toggleFullscreen } = useFullscreen()
  const [showQr, setShowQr] = useState(false)
  const [qrKey, setQrKey] = useState(0)
  const lang = i18n.language?.slice(0, 2) || 'en'
  const pollUrl = `${window.location.origin}/${lang}/poll/${id}`
  const scale = data.ratingScale ?? 5

  useEffect(() => {
    getRatingResponses(id).then(({ responses: r }) => setResponses(r)).catch(() => {})
  }, [id])

  useTableChannel('rating_responses', id, () => getRatingResponses(id).then(({ responses: r }) => setResponses(r)).catch(() => {}))

  useEffect(() => { if (duration !== undefined && duration <= 0) setClosed(true) }, [duration]) // eslint-disable-line react-hooks/exhaustive-deps -- setClosed is stable; only react to duration hitting 0

  const total = responses.length
  const avg = total > 0 ? (responses.reduce((s, r) => s + r.value, 0) / total).toFixed(1) : null
  const counts = Array.from({ length: scale }, (_, i) => ({ value: i + 1, count: responses.filter(r => r.value === i + 1).length }))
  const maxCount = Math.max(...counts.map(c => c.count), 1)

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh', bgcolor: 'background.default', p: { xs: 3, md: 6 }, gap: 4 }}>
      <Stack direction='row' alignItems='flex-start' justifyContent='space-between' gap={2}>
        <Stack gap={1.5} flex={1}>
          <Typography variant='h3' fontWeight={700} sx={{ wordBreak: 'break-word', lineHeight: 1.2 }}>{data.title}</Typography>
          {data.description && <CollapsibleDescription text={data.description} />}
          <Stack direction='row' alignItems='center' gap={1}>
            {!closed
              ? <TimeRemain duration={duration} setDuration={setDuration} date={data.createdAt?.seconds * 1000} durationMinutes={data.durationMinutes} />
              : <Typography variant='caption' color='text.secondary'>{t('poll.closed')}</Typography>}
            {total > 0 && <Chip label={<Typography variant='caption' fontWeight={600}>{t('poll.ratingVotes', { n: total })}</Typography>} size='small' variant='outlined' />}
          </Stack>
        </Stack>
        <Stack direction='row' alignItems='center' gap={1} flexShrink={0}>
          <Tooltip title={t('present.qrTooltip')} placement='bottom'>
            <IconButton onClick={() => { setShowQr(v => !v); setQrKey(k => k + 1) }} sx={{ minWidth: 48, minHeight: 48, color: showQr ? 'primary.main' : 'inherit' }}><QrCode2 /></IconButton>
          </Tooltip>
          <IconButton onClick={toggleFullscreen} sx={{ minWidth: 48, minHeight: 48 }}>
            {isFullscreen ? <FullscreenExit /> : <Fullscreen />}
          </IconButton>
        </Stack>
      </Stack>
      <Box sx={{ flex: 1, position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 3 }}>
        {total === 0
          ? <Typography variant='h6' color='text.disabled'>{t('poll.noVotesYet')}</Typography>
          : (
            <>
              <Stack direction='row' alignItems='baseline' gap={2}>
                <Typography variant='h1' fontWeight={800}>{avg}</Typography>
                <Typography variant='h4' color='text.secondary'>/ {scale}</Typography>
              </Stack>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, maxWidth: 600 }}>
                {[...counts].reverse().map(({ value, count }) => (
                  <Stack key={value} direction='row' alignItems='center' gap={2}>
                    <Typography variant='h6' sx={{ minWidth: 24, textAlign: 'right', color: 'text.secondary' }}>{value}</Typography>
                    <Box sx={{ flex: 1, height: 16, borderRadius: 2, bgcolor: 'action.hover', overflow: 'hidden' }}>
                      <Box sx={{ width: `${(count / maxCount) * 100}%`, height: '100%', borderRadius: 2, bgcolor: 'primary.main', transition: 'width 0.6s ease' }} />
                    </Box>
                    <Typography variant='body1' color='text.secondary' sx={{ minWidth: 32, textAlign: 'right' }}>{count}</Typography>
                  </Stack>
                ))}
              </Box>
            </>
            )}
        {showQr && <DraggableQr key={qrKey} url={pollUrl} />}
      </Box>
    </Box>
  )
}
PresentRating.propTypes = { data: PropTypes.object.isRequired, id: PropTypes.string.isRequired }
