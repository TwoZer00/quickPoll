import { useLoaderData, useParams } from 'react-router-dom'
import { Box, Chip, IconButton, Stack, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material'
import { useState, useMemo, useEffect, useRef, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { BarChart as BarChartIcon, DonutLarge, HowToVote, Fullscreen, FullscreenExit, QrCode2, Add, Remove } from '@mui/icons-material'
import { QRCodeCanvas } from 'qrcode.react'
import { useVoteCounts } from '../components/poll/OptionsList'
import BarChartView from '../components/charts/BarChartView'
import PieChartView from '../components/charts/PieChartView'
import WordCloudView from '../components/charts/WordCloudView'
import TimeRemain from '../components/poll/TimeRemain'
import { assignColors } from '../utils/color'
import CollapsibleDescription from '../components/CollapsibleDescription'
import { getWordResponses, getRatingResponses, getRankingResponses } from '../supabase/utils'
import { supabase } from '../supabase/init'
import PropTypes from 'prop-types'

const QR_MIN = 80
const QR_MAX = 320
const QR_DEFAULT = 160

function DraggableQr ({ url }) {
  const [pos, setPos] = useState(null)
  const [size, setSize] = useState(QR_DEFAULT)
  const [showHint, setShowHint] = useState(true)
  const containerRef = useRef(null)
  const dragging = useRef(false)
  const dragOffset = useRef({ x: 0, y: 0 })
  const posRef = useRef(pos)
  const sizeRef = useRef(size)

  useEffect(() => { posRef.current = pos }, [pos])
  useEffect(() => { sizeRef.current = size }, [size])
  useEffect(() => {
    const t = setTimeout(() => setShowHint(false), 4000)
    return () => clearTimeout(t)
  }, [])

  const onMouseDown = useCallback((e) => {
    e.preventDefault()
    const el = containerRef.current
    if (!el) return
    if (!posRef.current) {
      const rect = el.getBoundingClientRect()
      const parent = el.parentElement.getBoundingClientRect()
      setPos({ x: rect.left - parent.left, y: rect.top - parent.top })
      dragOffset.current = { x: e.clientX - (rect.left - parent.left), y: e.clientY - (rect.top - parent.top) }
    } else {
      dragOffset.current = { x: e.clientX - posRef.current.x, y: e.clientY - posRef.current.y }
    }
    dragging.current = true
    const onMove = (e) => {
      if (!dragging.current) return
      const parent = containerRef.current?.parentElement
      if (!parent) return
      const { width, height } = parent.getBoundingClientRect()
      const x = Math.max(0, Math.min(e.clientX - dragOffset.current.x, width - sizeRef.current - 16))
      const y = Math.max(0, Math.min(e.clientY - dragOffset.current.y, height - sizeRef.current - 16))
      setPos({ x, y })
    }
    const onUp = () => {
      dragging.current = false
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
    }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  }, [])

  const onWheel = useCallback((e) => {
    e.preventDefault()
    setSize(s => Math.max(QR_MIN, Math.min(QR_MAX, s - Math.sign(e.deltaY) * 16)))
  }, [])

  return (
    <Box
      ref={containerRef}
      onMouseDown={onMouseDown}
      onWheel={onWheel}
      sx={{
        position: 'absolute',
        ...(pos ? { left: pos.x, top: pos.y } : { bottom: 24, right: 24 }),
        p: 1.5,
        bgcolor: '#fff',
        borderRadius: 3,
        boxShadow: 8,
        cursor: 'grab',
        userSelect: 'none',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 0.75,
        zIndex: 10,
        '&:active': { cursor: 'grabbing' }
      }}
    >
      <QRCodeCanvas value={url} size={size} />
      <Stack direction='row' alignItems='center' justifyContent='center' gap={0.5}>
        <IconButton size='small' onClick={(e) => { e.stopPropagation(); setSize(s => Math.max(QR_MIN, s - 24)) }} sx={{ color: 'text.disabled', p: 0.25 }}>
          <Remove sx={{ fontSize: 14 }} />
        </IconButton>
        <IconButton size='small' onClick={(e) => { e.stopPropagation(); setSize(s => Math.min(QR_MAX, s + 24)) }} sx={{ color: 'text.disabled', p: 0.25 }}>
          <Add sx={{ fontSize: 14 }} />
        </IconButton>
      </Stack>
      {showHint && (
        <Box
          onClick={(e) => { e.stopPropagation(); setShowHint(false) }}
          sx={{
            position: 'absolute',
            inset: 0,
            borderRadius: 3,
            bgcolor: 'rgba(0,0,0,0.72)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1,
            cursor: 'pointer',
            animation: 'fadeOut 0.5s ease 3.5s forwards',
            '@keyframes fadeOut': { to: { opacity: 0, pointerEvents: 'none' } }
          }}
        >
          {[{ icon: '✥', text: 'Drag to move' }, { icon: '+', text: 'Click +/− to resize' }].map(({ icon, text }) => (
            <Stack key={text} direction='row' alignItems='center' gap={1}>
              <Typography sx={{ fontSize: 14, color: '#fff', fontWeight: 700, minWidth: 20, textAlign: 'center' }}>{icon}</Typography>
              <Typography variant='caption' sx={{ color: 'rgba(255,255,255,0.85)', whiteSpace: 'nowrap' }}>{text}</Typography>
            </Stack>
          ))}
          <Typography variant='caption' sx={{ color: 'rgba(255,255,255,0.4)', mt: 0.5, fontSize: '0.6rem' }}>tap to dismiss</Typography>
        </Box>
      )}
    </Box>
  )
}

DraggableQr.propTypes = { url: PropTypes.string.isRequired }

function useFullscreen () {
  const [isFullscreen, setIsFullscreen] = useState(false)
  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', handler)
    return () => document.removeEventListener('fullscreenchange', handler)
  }, [])
  const toggle = () => {
    if (!document.fullscreenElement) { document.documentElement.requestFullscreen(); setIsFullscreen(true) } else { document.exitFullscreen(); setIsFullscreen(false) }
  }
  return { isFullscreen, toggle }
}

function PresentWordCloud ({ data, id }) {
  const { t } = useTranslation()
  const [responses, setResponses] = useState([])
  const [duration, setDuration] = useState()
  const [closed, setClosed] = useState(data.closed)
  const { isFullscreen, toggle: toggleFullscreen } = useFullscreen()
  const [showQr, setShowQr] = useState(false)
  const [qrKey, setQrKey] = useState(0)
  const lang = localStorage.getItem('i18nextLng')?.slice(0, 2) || 'en'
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

  useEffect(() => { getWordResponses(id).then(({ responses }) => setResponses(responses)) }, [id])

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
          <Tooltip title='QR · drag to move · +/− to resize' placement='bottom'>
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
  const { isFullscreen, toggle: toggleFullscreen } = useFullscreen()
  const [showQr, setShowQr] = useState(false)
  const [qrKey, setQrKey] = useState(0)
  const lang = localStorage.getItem('i18nextLng')?.slice(0, 2) || 'en'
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

  useEffect(() => { if (duration !== undefined && duration <= 0) setClosed(true) }, [duration])

  useEffect(() => {
    const channel = supabase.channel(`poll_close:${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'polls', filter: `id=eq.${id}` }, (payload) => {
        if (payload.new?.closed_at) setClosed(true)
      })
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [id])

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
          <Tooltip title='QR · drag to move · +/− to resize' placement='bottom'>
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
              : <PieChartView options={coloredOptions} voteCounts={voteCounts} size={pieSize} />}
        {showQr && <DraggableQr key={qrKey} url={pollUrl} />}
      </Box>
    </Box>
  )
}

PresentMultipleChoice.propTypes = {
  data: PropTypes.object.isRequired,
  id: PropTypes.string.isRequired
}

function PresentRating ({ data, id }) {
  const { t } = useTranslation()
  const [responses, setResponses] = useState([])
  const [duration, setDuration] = useState()
  const [closed, setClosed] = useState(data.closed)
  const { isFullscreen, toggle: toggleFullscreen } = useFullscreen()
  const [showQr, setShowQr] = useState(false)
  const [qrKey, setQrKey] = useState(0)
  const lang = localStorage.getItem('i18nextLng')?.slice(0, 2) || 'en'
  const pollUrl = `${window.location.origin}/${lang}/poll/${id}`
  const scale = data.ratingScale ?? 5

  useEffect(() => { getRatingResponses(id).then(({ responses }) => setResponses(responses)) }, [id])

  useEffect(() => {
    const channel = supabase.channel(`rating_responses:${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rating_responses', filter: `poll_id=eq.${id}` }, () => {
        getRatingResponses(id).then(({ responses }) => setResponses(responses))
      }).subscribe()
    return () => supabase.removeChannel(channel)
  }, [id])

  useEffect(() => { if (duration !== undefined && duration <= 0) setClosed(true) }, [duration])
  useEffect(() => {
    const channel = supabase.channel(`poll_close:${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'polls', filter: `id=eq.${id}` }, (payload) => {
        if (payload.new?.closed_at) setClosed(true)
      }).subscribe()
    return () => supabase.removeChannel(channel)
  }, [id])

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
          <Tooltip title='QR · drag to move · +/− to resize' placement='bottom'>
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

function PresentRanking ({ data, id }) {
  const { t } = useTranslation()
  const [responses, setResponses] = useState([])
  const [duration, setDuration] = useState()
  const [closed, setClosed] = useState(data.closed)
  const { isFullscreen, toggle: toggleFullscreen } = useFullscreen()
  const [showQr, setShowQr] = useState(false)
  const [qrKey, setQrKey] = useState(0)
  const lang = localStorage.getItem('i18nextLng')?.slice(0, 2) || 'en'
  const pollUrl = `${window.location.origin}/${lang}/poll/${id}`
  const opts = data.options ?? []
  const n = opts.length

  useEffect(() => { getRankingResponses(id).then(({ responses }) => setResponses(responses)) }, [id])

  useEffect(() => {
    const channel = supabase.channel(`ranking_responses:${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ranking_responses', filter: `poll_id=eq.${id}` }, () => {
        getRankingResponses(id).then(({ responses }) => setResponses(responses))
      }).subscribe()
    return () => supabase.removeChannel(channel)
  }, [id])

  useEffect(() => { if (duration !== undefined && duration <= 0) setClosed(true) }, [duration])
  useEffect(() => {
    const channel = supabase.channel(`poll_close:${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'polls', filter: `id=eq.${id}` }, (payload) => {
        if (payload.new?.closed_at) setClosed(true)
      }).subscribe()
    return () => supabase.removeChannel(channel)
  }, [id])

  const voters = new Set(responses.map(r => r.user_id))
  const scores = Object.fromEntries(opts.map(o => [o.id, 0]))
  voters.forEach(userId => {
    responses.filter(r => r.user_id === userId).sort((a, b) => a.position - b.position)
      .forEach(({ option_id: optionId, position }) => { if (scores[optionId] !== undefined) scores[optionId] += (n - position + 1) })
  })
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
          <Tooltip title='QR · drag to move · +/− to resize' placement='bottom'>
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

export default function PresentPoll () {
  const data = useLoaderData()
  const { id } = useParams()
  if (data.pollType === 'word_cloud') return <PresentWordCloud data={data} id={id} />
  if (data.pollType === 'rating') return <PresentRating data={data} id={id} />
  if (data.pollType === 'ranking') return <PresentRanking data={data} id={id} />
  return <PresentMultipleChoice data={data} id={id} />
}
