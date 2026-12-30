import { Box, Chip, IconButton, Stack, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material'
import { BarChart as BarChartIcon, CompareArrows, DonutLarge, Fullscreen, FullscreenExit, HowToVote, QrCode2 } from '@mui/icons-material'
import { useState, useMemo, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import useVoteCounts from '../../../hook/useVoteCounts'
import usePollClosed from '../../../hook/usePollClosed'
import useFullscreen from '../../../hook/useFullscreen'
import { assignColors } from '../../../utils/color'
import BarChartView from '../../charts/BarChartView'
import PieChartView from '../../charts/PieChartView'
import VersusView from '../VersusView'
import TimeRemain from '../TimeRemain'
import CollapsibleDescription from '../../CollapsibleDescription'
import DraggableQr from './DraggableQr'
import PropTypes from 'prop-types'

export default function PresentMultipleChoice ({ data, id }) {
  const { t, i18n } = useTranslation()
  const { voteCounts } = useVoteCounts(id, data.options)
  const versusAvailable = data.versus && data.options.length === 2
  const [viewMode, setViewMode] = useState(versusAvailable ? 'versus' : 'bars')
  const { closed, setClosed, durationMinutes } = usePollClosed(id, data.closed, data.durationMinutes)
  const { isFullscreen, toggle: toggleFullscreen } = useFullscreen()
  const [showQr, setShowQr] = useState(false)
  const [qrKey, setQrKey] = useState(0)
  const lang = i18n.language?.slice(0, 2) || 'en'
  const pollUrl = `${window.location.origin}/${lang}/poll/${id}`
  const coloredOptions = useMemo(() => assignColors(data.options), [data.options])
  const total = useMemo(() => Object.values(voteCounts).reduce((a, b) => a + b, 0), [voteCounts])

  const chartRef = useRef(null)
  const [chartSize, setChartSize] = useState({ w: 0, h: 0 })

  useEffect(() => {
    const el = chartRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      setChartSize({ w: entry.contentRect.width, h: entry.contentRect.height })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const scale = useMemo(() => chartSize.w > 0 ? Math.min(chartSize.w / 480, chartSize.h / 320, 2.5) : 1, [chartSize])
  const pieSize = useMemo(() => chartSize.h > 0 ? Math.round(Math.min(chartSize.h * 0.8, chartSize.w * 0.45, 520)) : 320, [chartSize])

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh', bgcolor: 'background.default', p: { xs: 3, md: 6 }, gap: 4 }}>
      <Stack direction='row' alignItems='flex-start' justifyContent='space-between' gap={2}>
        <Stack gap={1.5} flex={1}>
          <Typography variant='h3' fontWeight={700} sx={{ wordBreak: 'break-word', lineHeight: 1.2 }}>{data.title}</Typography>
          {data.description && <CollapsibleDescription text={data.description} />}
          <Stack direction='row' alignItems='center' gap={1}>
            {!closed
              ? <TimeRemain createdAtMs={data.createdAt?.seconds * 1000} durationMinutes={durationMinutes} onExpire={() => setClosed(true)} />
              : <Typography variant='caption' color='text.secondary'>{t('poll.closed')}</Typography>}
            {total > 0 && <Chip icon={<HowToVote fontSize='small' />} label={<Typography variant='caption' fontWeight={600}>{total}</Typography>} size='small' variant='outlined' />}
          </Stack>
        </Stack>
        <Stack direction='row' gap={1} alignItems='center' flexShrink={0}>
          <ToggleButtonGroup
            value={viewMode} exclusive onChange={(_, v) => v && setViewMode(v)} size='small'
            sx={{ '& .MuiToggleButton-root': { borderRadius: '20px !important', px: 2, minWidth: 48, minHeight: 48, border: '1px solid', borderColor: 'divider' } }}
          >
            <ToggleButton value='bars'><BarChartIcon /></ToggleButton>
            <ToggleButton value='pie'><DonutLarge /></ToggleButton>
            {versusAvailable && <ToggleButton value='versus'><CompareArrows /></ToggleButton>}
          </ToggleButtonGroup>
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
      <Box ref={chartRef} sx={{ flex: 1, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {data.blind && !closed
          ? <Typography variant='h6' color='text.disabled'>{t('poll.blindActive')}</Typography>
          : total === 0
            ? <Typography variant='h6' color='text.disabled'>{t('poll.noVotesYet')}</Typography>
            : viewMode === 'bars'
              ? <Box sx={{ width: '100%' }}><BarChartView options={coloredOptions} voteCounts={voteCounts} scale={scale} /></Box>
              : viewMode === 'pie'
                ? <PieChartView options={coloredOptions} voteCounts={voteCounts} size={pieSize} />
                : <VersusView options={coloredOptions} voteCounts={voteCounts} width={chartSize.w || '100%'} height={Math.min(chartSize.h * 0.4, 280)} />}
        {showQr && <DraggableQr key={qrKey} url={pollUrl} />}
      </Box>
    </Box>
  )
}
PresentMultipleChoice.propTypes = { data: PropTypes.object.isRequired, id: PropTypes.string.isRequired }
