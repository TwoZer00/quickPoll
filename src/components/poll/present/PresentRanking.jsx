import { Box, Chip, IconButton, Stack, Tooltip, Typography } from '@mui/material'
import { Fullscreen, FullscreenExit, QrCode2 } from '@mui/icons-material'
import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import usePollClosed from '../../../hook/usePollClosed'
import useFullscreen from '../../../hook/useFullscreen'
import useTableChannel from '../../../hook/useTableChannel'
import { getRankingResponses } from '../../../supabase/utils'
import { computeBordaScores } from '../../../utils/utils'
import TimeRemain from '../TimeRemain'
import CollapsibleDescription from '../../CollapsibleDescription'
import DraggableQr from './DraggableQr'
import PropTypes from 'prop-types'

export default function PresentRanking ({ data, id }) {
  const { t, i18n } = useTranslation()
  const [responses, setResponses] = useState([])
  const [duration, setDuration] = useState()
  const [closed, setClosed] = usePollClosed(id, data.closed)
  const { isFullscreen, toggle: toggleFullscreen } = useFullscreen()
  const [showQr, setShowQr] = useState(false)
  const [qrKey, setQrKey] = useState(0)
  const lang = i18n.language?.slice(0, 2) || 'en'
  const pollUrl = `${window.location.origin}/${lang}/poll/${id}`
  const opts = data.options ?? []

  useEffect(() => {
    getRankingResponses(id).then(({ responses: r }) => setResponses(r)).catch(() => {})
  }, [id])

  useTableChannel('ranking_responses', id, () => getRankingResponses(id).then(({ responses: r }) => setResponses(r)).catch(() => {}))

  useEffect(() => { if (duration !== undefined && duration <= 0) setClosed(true) }, [duration]) // eslint-disable-line react-hooks/exhaustive-deps -- setClosed is stable; only react to duration hitting 0

  const scores = computeBordaScores(opts, responses)
  const voters = new Set(responses.map(r => r.user_id))
  const sortedByScore = [...opts].sort((a, b) => scores[b.id] - scores[a.id])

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
            {voters.size > 0 && <Chip label={<Typography variant='caption' fontWeight={600}>{t('poll.rankingVoters', { n: voters.size })}</Typography>} size='small' variant='outlined' />}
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
      <Box sx={{ flex: 1, position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 2, maxWidth: 700 }}>
        {voters.size === 0
          ? <Typography variant='h6' color='text.disabled'>{t('poll.noVotesYet')}</Typography>
          : sortedByScore.map((opt, i) => (
            <Stack key={opt.id} direction='row' alignItems='center' gap={3}>
              <Typography variant='h4' fontWeight={800} color='primary.main' sx={{ minWidth: 40 }}>{i + 1}</Typography>
              <Box sx={{ flex: 1 }}>
                <Typography variant='h5' fontWeight={600}>{opt.title}</Typography>
                <Box sx={{ mt: 0.5, height: 8, borderRadius: 2, bgcolor: 'action.hover', overflow: 'hidden' }}>
                  <Box sx={{ width: `${scores[opt.id] > 0 ? (scores[opt.id] / scores[sortedByScore[0].id]) * 100 : 0}%`, height: '100%', borderRadius: 2, bgcolor: 'primary.main', transition: 'width 0.6s ease' }} />
                </Box>
              </Box>
              <Typography variant='h6' color='text.secondary'>{scores[opt.id]}</Typography>
            </Stack>
          ))}
        {showQr && <DraggableQr key={qrKey} url={pollUrl} />}
      </Box>
    </Box>
  )
}
PresentRanking.propTypes = { data: PropTypes.object.isRequired, id: PropTypes.string.isRequired }
