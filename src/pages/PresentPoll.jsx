import { useLoaderData, useParams } from 'react-router-dom'
import { Box, Chip, IconButton, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import { useState, useMemo, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { BarChart as BarChartIcon, DonutLarge, HowToVote, Fullscreen, FullscreenExit } from '@mui/icons-material'
import { useVoteCounts } from '../components/poll/OptionsList'
import BarChartView from '../components/charts/BarChartView'
import PieChartView from '../components/charts/PieChartView'
import WordCloudView from '../components/charts/WordCloudView'
import TimeRemain from '../components/poll/TimeRemain'
import { assignColors } from '../utils/color'
import { getWordResponses } from '../supabase/utils'
import { supabase } from '../supabase/init'
import PropTypes from 'prop-types'

function PresentWordCloud ({ data, id }) {
  const { t } = useTranslation()
  const [responses, setResponses] = useState([])
  const [duration, setDuration] = useState()
  const [closed, setClosed] = useState(data.closed)
  const [isFullscreen, setIsFullscreen] = useState(false)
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
    getWordResponses(id).then(({ responses }) => setResponses(responses))
  }, [id])

  useEffect(() => {
    const channel = supabase.channel(`word_responses:${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'word_responses', filter: `poll_id=eq.${id}` }, () => {
        getWordResponses(id).then(({ responses }) => setResponses(responses))
      })
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [id])

  useEffect(() => { if (duration !== undefined && duration <= 0) setClosed(true) }, [duration])

  useEffect(() => {
    const channel = supabase.channel(`poll_close:${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'polls', filter: `id=eq.${id}` }, (payload) => {
        if (payload.new?.closed_at) setClosed(true)
      })
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [id])

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) { document.documentElement.requestFullscreen(); setIsFullscreen(true) } else { document.exitFullscreen(); setIsFullscreen(false) }
  }

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', handler)
    return () => document.removeEventListener('fullscreenchange', handler)
  }, [])

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh', bgcolor: 'background.default', p: { xs: 3, md: 6 }, gap: 4 }}>
      <Stack direction='row' alignItems='flex-start' justifyContent='space-between' gap={2}>
        <Stack gap={1.5} flex={1}>
          <Typography variant='h3' fontWeight={700} sx={{ wordBreak: 'break-word', lineHeight: 1.2 }}>{data.title}</Typography>
          <Stack direction='row' alignItems='center' gap={1}>
            {!closed
              ? <TimeRemain duration={duration} setDuration={setDuration} date={data.createdAt?.seconds * 1000} durationMinutes={data.durationMinutes} />
              : <Typography variant='caption' color='text.secondary'>{t('poll.closed')}</Typography>}
            {responses.length > 0 && <Chip icon={<HowToVote fontSize='small' />} label={<Typography variant='caption' fontWeight={600}>{responses.length}</Typography>} size='small' variant='outlined' />}
          </Stack>
        </Stack>
        <Stack direction='row' alignItems='center' gap={1} flexShrink={0}>
          <IconButton onClick={toggleFullscreen} sx={{ minWidth: 48, minHeight: 48 }}>
            {isFullscreen ? <FullscreenExit /> : <Fullscreen />}
          </IconButton>
        </Stack>
      </Stack>
      <Box ref={cloudContainerRef} sx={{ flex: 1, minHeight: 0, position: 'relative', overflow: 'hidden' }}>
        {responses.length === 0
          ? <Typography variant='h6' color='text.disabled'>{t('poll.noVotesYet')}</Typography>
          : <WordCloudView responses={responses} width={cloudSize.w} height={cloudSize.h} />}
      </Box>
    </Box>
  )
}

PresentWordCloud.propTypes = {
  data: PropTypes.object.isRequired,
  id: PropTypes.string.isRequired
}

function PresentMultipleChoice ({ data, id }) {
  const { t } = useTranslation()
  const { voteCounts } = useVoteCounts(id, data.options)
  const [viewMode, setViewMode] = useState('bars')
  const [duration, setDuration] = useState()
  const [closed, setClosed] = useState(data.closed)
  const [isFullscreen, setIsFullscreen] = useState(false)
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

  useEffect(() => { if (duration !== undefined && duration <= 0) setClosed(true) }, [duration])

  useEffect(() => {
    const channel = supabase.channel(`poll_close:${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'polls', filter: `id=eq.${id}` }, (payload) => {
        if (payload.new?.closed_at) setClosed(true)
      })
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [id])

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) { document.documentElement.requestFullscreen(); setIsFullscreen(true) } else { document.exitFullscreen(); setIsFullscreen(false) }
  }

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', handler)
    return () => document.removeEventListener('fullscreenchange', handler)
  }, [])

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh', bgcolor: 'background.default', p: { xs: 3, md: 6 }, gap: 4 }}>
      <Stack direction='row' alignItems='flex-start' justifyContent='space-between' gap={2}>
        <Stack gap={1.5} flex={1}>
          <Typography variant='h3' fontWeight={700} sx={{ wordBreak: 'break-word', lineHeight: 1.2 }}>{data.title}</Typography>
          <Stack direction='row' alignItems='center' gap={1}>
            {!closed
              ? <TimeRemain duration={duration} setDuration={setDuration} date={data.createdAt?.seconds * 1000} durationMinutes={data.durationMinutes} />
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
          </ToggleButtonGroup>
          <IconButton onClick={toggleFullscreen} sx={{ minWidth: 48, minHeight: 48 }}>
            {isFullscreen ? <FullscreenExit /> : <Fullscreen />}
          </IconButton>
        </Stack>
      </Stack>
      <Box ref={chartRef} sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {data.blind && !closed
          ? <Typography variant='h6' color='text.disabled'>{t('poll.blindActive')}</Typography>
          : total === 0
            ? <Typography variant='h6' color='text.disabled'>{t('poll.noVotesYet')}</Typography>
            : viewMode === 'bars'
              ? <Box sx={{ width: '100%' }}><BarChartView options={coloredOptions} voteCounts={voteCounts} scale={scale} /></Box>
              : <PieChartView options={coloredOptions} voteCounts={voteCounts} size={pieSize} />}
      </Box>
    </Box>
  )
}

PresentMultipleChoice.propTypes = {
  data: PropTypes.object.isRequired,
  id: PropTypes.string.isRequired
}

export default function PresentPoll () {
  const data = useLoaderData()
  const { id } = useParams()
  if (data.pollType === 'word_cloud') return <PresentWordCloud data={data} id={id} />
  return <PresentMultipleChoice data={data} id={id} />
}
