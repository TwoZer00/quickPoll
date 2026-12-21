import { Box, Chip, IconButton, Stack, Tooltip, Typography } from '@mui/material'
import { Fullscreen, FullscreenExit, HowToVote, QrCode2 } from '@mui/icons-material'
import { useState, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import usePollClosed from '../../../hook/usePollClosed'
import useFullscreen from '../../../hook/useFullscreen'
import useTableChannel from '../../../hook/useTableChannel'
import { getWordResponses } from '../../../supabase/utils'
import WordCloudView from '../../charts/WordCloudView'
import TimeRemain from '../TimeRemain'
import CollapsibleDescription from '../../CollapsibleDescription'
import DraggableQr from './DraggableQr'
import PropTypes from 'prop-types'

export default function PresentWordCloud ({ data, id }) {
  const { t, i18n } = useTranslation()
  const [responses, setResponses] = useState([])
  const [duration, setDuration] = useState()
  const [closed, setClosed] = usePollClosed(id, data.closed)
  const { isFullscreen, toggle: toggleFullscreen } = useFullscreen()
  const [showQr, setShowQr] = useState(false)
  const [qrKey, setQrKey] = useState(0)
  const lang = i18n.language?.slice(0, 2) || 'en'
  const pollUrl = `${window.location.origin}/${lang}/poll/${id}`
  const cloudContainerRef = useRef(null)
  const [cloudSize, setCloudSize] = useState({ w: 0, h: 0 })

  useEffect(() => {
    const el = cloudContainerRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      setCloudSize({ w: entry.contentRect.width, h: entry.contentRect.height })
    })
    ro.observe(el)
    setCloudSize({ w: el.offsetWidth, h: el.offsetHeight })
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    getWordResponses(id).then(({ responses: r }) => setResponses(r)).catch(() => {})
  }, [id])

  useTableChannel('word_responses', id, () => getWordResponses(id).then(({ responses: r }) => setResponses(r)).catch(() => {}))

  useEffect(() => { if (duration !== undefined && duration <= 0) setClosed(true) }, [duration]) // eslint-disable-line react-hooks/exhaustive-deps -- setClosed is stable; only react to duration hitting 0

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
            {responses.length > 0 && <Chip icon={<HowToVote fontSize='small' />} label={<Typography variant='caption' fontWeight={600}>{responses.length}</Typography>} size='small' variant='outlined' />}
          </Stack>
        </Stack>
        <Stack direction='row' alignItems='center' gap={1} flexShrink={0}>
          <Tooltip title={t('present.qrTooltip')} placement='bottom'>
            <IconButton onClick={() => { setShowQr(v => !v); setQrKey(k => k + 1) }} sx={{ minWidth: 48, minHeight: 48, color: showQr ? 'primary.main' : 'inherit' }}>
              <QrCode2 />
            </IconButton>
          </Tooltip>
          <IconButton onClick={toggleFullscreen} sx={{ minWidth: 48, minHeight: 48 }}>
            {isFullscreen ? <FullscreenExit /> : <Fullscreen />}
          </IconButton>
        </Stack>
      </Stack>
      <Box ref={cloudContainerRef} sx={{ flex: 1, minHeight: 0, position: 'relative', overflow: 'hidden' }}>
        {responses.length === 0
          ? <Typography variant='h6' color='text.disabled'>{t('poll.noVotesYet')}</Typography>
          : <WordCloudView responses={responses} width={cloudSize.w} height={cloudSize.h} />}
        {showQr && <DraggableQr key={qrKey} url={pollUrl} />}
      </Box>
    </Box>
  )
}
PresentWordCloud.propTypes = { data: PropTypes.object.isRequired, id: PropTypes.string.isRequired }
