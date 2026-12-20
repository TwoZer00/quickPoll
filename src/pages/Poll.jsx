import { useLoaderData, useOutletContext, useParams, useSearchParams, Link } from 'react-router-dom'
import { Box, Button, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, LinearProgress, Paper, Skeleton, Stack, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material'
import { Add, CloudOutlined, FormatListBulleted, HowToVote, RemoveCircle, DeleteForever as DeleteForeverIcon, LockOutlined, MoreTime } from '@mui/icons-material'
import { useEffect, useRef, useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@mui/material/styles'
import { getResults, setVote, getWordResponses, setWordResponse, getRatingResponses, setRatingResponse, getRankingResponses, setRankingResponse, closePoll, extendPoll, requestStateEnum } from '../supabase/utils'
import dayjs from 'dayjs'
import GoogleAd from '../components/GoogleAd'
import useTitle from '../hook/useTitle'
import ShareMenu from '../components/poll/ShareMenu'
import OptionsList, { useVoteCounts } from '../components/poll/OptionsList'
import TimeRemain from '../components/poll/TimeRemain'
import PageWrapper from '../components/PageWrapper'
import { track } from '../utils/analytics'
import { saveLastPoll, getLastPolls } from '../utils/storage'
import usePullToRefresh from '../hook/usePullToRefresh'
import WordCloudView from '../components/charts/WordCloudView'
import CollapsibleDescription from '../components/CollapsibleDescription'
import { supabase } from '../supabase/init'
import PropTypes from 'prop-types'
import { DndContext, closestCenter, PointerSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

function CloseVoteIcon () {
  return (
    <Box sx={{ position: 'relative', width: 24, height: 24, display: 'inline-flex' }}>
      <HowToVote sx={{ fontSize: 24 }} />
      <RemoveCircle sx={{ fontSize: 11, position: 'absolute', bottom: -1, right: -2, color: 'error.main', bgcolor: 'background.paper', borderRadius: '50%' }} />
    </Box>
  )
}

function WordListView ({ responses }) {
  const theme = useTheme()
  const words = useMemo(() => {
    const map = {}
    responses.forEach(({ response }) => {
      const w = response.trim().toLowerCase()
      if (w) map[w] = (map[w] || 0) + 1
    })
    return Object.entries(map).map(([text, count]) => ({ text, count })).sort((a, b) => b.count - a.count)
  }, [responses])
  const max = words.length ? words[0].count : 1
  return (
    <Box sx={{ height: '100%', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 0.5 }}>
      {words.map(({ text, count }) => (
        <Stack key={text} direction='row' alignItems='center' gap={1}>
          <Typography variant='body2' sx={{ minWidth: 100, maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{text}</Typography>
          <Box sx={{ flex: 1, height: 6, borderRadius: 1, bgcolor: 'action.hover' }}>
            <Box sx={{ width: `${(count / max) * 100}%`, height: '100%', borderRadius: 1, bgcolor: theme.palette.primary.main, transition: 'width 0.4s ease' }} />
          </Box>
          <Typography variant='caption' color='text.secondary' sx={{ minWidth: 24, textAlign: 'right' }}>{count}</Typography>
        </Stack>
      ))}
    </Box>
  )
}
WordListView.propTypes = { responses: PropTypes.array.isRequired }

function WordCloudPoll ({ data, id }) {
  const { t } = useTranslation()
  const { setMessage } = useOutletContext()
  const [responses, setResponses] = useState([])
  const [userResponse, setUserResponse] = useState(null)
  const [input, setInput] = useState('')
  const [state, setState] = useState(requestStateEnum.none)
  const [duration, setDuration] = useState()
  const [closed, setClosed] = useState(data.closed)
  const [view, setView] = useState('cloud')
  const [authorId, setAuthorId] = useState(null)
  useEffect(() => { supabase.auth.getUser().then(({ data: u }) => setAuthorId(u?.user?.id)) }, [])
  const isAuthorResolved = authorId === data.author_id
  const [confirmClose, setConfirmClose] = useState(false)
  const [confirmExtend, setConfirmExtend] = useState(false)
  const EXTEND_OPTIONS = [15, 30, 60]

  const handleExtendPoll = async (mins) => {
    await extendPoll(id, mins)
    setConfirmExtend(false)
    setMessage({ message: t('poll.extendSuccess'), severity: 'success' })
  }
  const handleClosePoll = async () => {
    await closePoll(id)
    setClosed(true)
    const polls = getLastPolls()
    const p = polls.find(p => p.id === id)
    if (p) saveLastPoll({ ...p, closedAt: new Date().toISOString() })
    setMessage({ message: t('poll.closedByAuthor'), severity: 'info' })
    setConfirmClose(false)
  }
  useEffect(() => {
    getWordResponses(id).then(({ responses, userResponse }) => {
      setResponses(responses)
      setUserResponse(userResponse)
      if (userResponse) setInput(userResponse)
    })
  }, [id])
  useEffect(() => {
    const channel = supabase.channel(`word_responses:${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'word_responses', filter: `poll_id=eq.${id}` }, () => {
        getWordResponses(id).then(({ responses }) => setResponses(responses))
      }).subscribe()
    return () => supabase.removeChannel(channel)
  }, [id])
  useEffect(() => { if (duration !== undefined && duration <= 0) setClosed(true) }, [duration])
  useEffect(() => {
    const channel = supabase.channel(`poll_close_wc:${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'polls', filter: `id=eq.${id}` }, (payload) => {
        if (payload.new?.closed_at) setClosed(true)
      }).subscribe()
    return () => supabase.removeChannel(channel)
  }, [id])
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!input.trim()) return
    setState(requestStateEnum.pending)
    try {
      await setWordResponse({ pollId: id, response: input.trim() })
      setUserResponse(input.trim())
      track('poll_voted', { pollId: id, pollType: 'word_cloud' })
      setState(requestStateEnum.success)
    } catch (error) {
      setMessage({ message: t(`errors.${error.code}`) || error.message, severity: 'error' })
      setState(requestStateEnum.error)
    }
  }
  return (
    <Box component={Paper} width='100%' variant='outlined' elevation={0} sx={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Box component='main' p={2.5} pb={1} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, flexShrink: 0 }}>
        <Stack direction='row' alignItems='flex-start' justifyContent='space-between' gap={1}>
          {data?.title ? <Typography variant='h4' component='h1' fontWeight={700} sx={{ overflow: 'hidden', textOverflow: 'ellipsis', wordBreak: 'break-word', flex: 1 }}>{data.title}</Typography> : <Skeleton variant='text' height={32} width='12ch' />}
          <Stack direction='row' alignItems='center' gap={1}>
            {isAuthorResolved && !closed && (
              <>
                <Tooltip title={t('poll.extendPoll')}><IconButton sx={{ minWidth: 48, minHeight: 48 }} onClick={() => setConfirmExtend(true)}><MoreTime /></IconButton></Tooltip>
                <Tooltip title={t('poll.closePoll')}><IconButton sx={{ minWidth: 48, minHeight: 48 }} onClick={() => setConfirmClose(true)}><CloseVoteIcon /></IconButton></Tooltip>
              </>
            )}
            <ShareMenu setMessage={setMessage} poll={data} options={[]} voteCounts={{}} responses={responses} />
          </Stack>
        </Stack>
        <CollapsibleDescription text={data?.description} />
        {!closed && (
          <Stack direction='row' alignItems='center' justifyContent='space-between' gap={1}>
            <Stack direction='row' alignItems='center' gap={1} flexWrap='wrap'>
              <TimeRemain duration={duration} setDuration={setDuration} date={data?.createdAt?.seconds * 1000} durationMinutes={data?.durationMinutes} />
              {data.blind && <Tooltip title={t('poll.blindActive')}><LockOutlined sx={{ fontSize: 16, color: 'text.disabled' }} /></Tooltip>}
            </Stack>
            <ToggleButtonGroup size='small' value={view} exclusive onChange={(_, v) => v && setView(v)}>
              <ToggleButton value='cloud'><CloudOutlined fontSize='small' /></ToggleButton>
              <ToggleButton value='list'><FormatListBulleted fontSize='small' /></ToggleButton>
            </ToggleButtonGroup>
          </Stack>
        )}
        {closed && <Typography variant='caption' color='text.secondary'>{t('poll.created', { date: dayjs(data.createdAt.seconds * 1000).format('DD/MM/YYYY HH:mm') })}</Typography>}
      </Box>
      <Box px={2.5} py={2} sx={{ maxHeight: 'calc(100dvh - 320px)', overflow: 'hidden' }}>
        {responses.length > 0 ? view === 'cloud' ? <WordCloudView responses={responses} /> : <WordListView responses={responses} /> : <Typography variant='body2' color='text.disabled' align='center' sx={{ py: 4 }}>{t('poll.noVotesYet')}</Typography>}
      </Box>
      <Box px={2.5} pb={2} pt={1} sx={{ flexShrink: 0, borderTop: 1, borderColor: 'divider' }}>
        {!closed
          ? (
            <Box component='form' onSubmit={handleSubmit} display='flex' gap={1}>
              <TextField size='small' fullWidth value={input} onChange={e => setInput(e.target.value)} placeholder={t('poll.wordCloudPlaceholder')} inputProps={{ maxLength: 50 }} disabled={state === requestStateEnum.pending} />
              <Button type='submit' variant='contained' size='small' disabled={!input.trim() || state === requestStateEnum.pending}>{userResponse ? t('poll.wordCloudUpdate') : t('poll.wordCloudSend')}</Button>
            </Box>
            )
          : <Typography variant='body2' color='text.secondary' align='center'>{t('poll.closed')}</Typography>}
      </Box>
      <LinearProgress variant='indeterminate' sx={{ visibility: state === requestStateEnum.pending ? 'visible' : 'hidden' }} />
      <Dialog open={confirmClose} onClose={() => setConfirmClose(false)} maxWidth='xs' fullWidth>
        <DialogTitle fontWeight={700}>{t('poll.closeConfirmTitle')}</DialogTitle>
        <DialogContent><Typography variant='body2' color='text.secondary'>{t('poll.closeConfirmBody')}</Typography></DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setConfirmClose(false)}>{t('common.cancel')}</Button>
          <Button variant='contained' color='error' onClick={handleClosePoll}>{t('poll.closePoll')}</Button>
        </DialogActions>
      </Dialog>
      <Dialog open={confirmExtend} onClose={() => setConfirmExtend(false)} maxWidth='xs' fullWidth>
        <DialogTitle fontWeight={700}>{t('poll.extendConfirmTitle')}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Typography variant='body2' color='text.secondary'>{t('poll.extendConfirmBody')}</Typography>
          <Stack direction='row' gap={1}>{EXTEND_OPTIONS.map(m => <Button key={m} variant='outlined' onClick={() => handleExtendPoll(m)} sx={{ flex: 1 }}>+{m}m</Button>)}</Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}><Button onClick={() => setConfirmExtend(false)}>{t('common.cancel')}</Button></DialogActions>
      </Dialog>
    </Box>
  )
}
WordCloudPoll.propTypes = { data: PropTypes.object.isRequired, id: PropTypes.string.isRequired }

function SortableItem ({ id, position, title, submitted }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
  const style = { transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : 'auto' }
  return (
    <Box
      ref={setNodeRef} style={style}
      sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 1.5, borderRadius: 1.5, border: '1px solid', borderColor: isDragging ? 'primary.main' : 'divider', bgcolor: isDragging ? 'action.selected' : 'background.paper', boxShadow: isDragging ? 4 : 0, cursor: submitted ? 'default' : 'grab', transition: 'box-shadow 0.2s, border-color 0.2s', userSelect: 'none' }}
      {...(submitted ? {} : { ...attributes, ...listeners })}
    >
      <Typography variant='caption' fontWeight={700} sx={{ minWidth: 20, color: 'primary.main' }}>{position}</Typography>
      <Typography variant='body2' sx={{ flex: 1 }}>{title}</Typography>
      {!submitted && <Box sx={{ color: 'text.disabled', fontSize: 18, lineHeight: 1 }}>⠿</Box>}
    </Box>
  )
}

SortableItem.propTypes = { id: PropTypes.string.isRequired, position: PropTypes.number.isRequired, title: PropTypes.string.isRequired, submitted: PropTypes.bool.isRequired }

function RankingPoll ({ data, id }) {
  const { t } = useTranslation()
  const { setMessage } = useOutletContext()
  const [items, setItems] = useState([])
  const [responses, setResponses] = useState([])
  const [submitted, setSubmitted] = useState(false)
  const [state, setState] = useState(requestStateEnum.none)
  const [duration, setDuration] = useState()
  const [closed, setClosed] = useState(data.closed)
  const [authorId, setAuthorId] = useState(null)
  const [confirmClose, setConfirmClose] = useState(false)
  const [confirmExtend, setConfirmExtend] = useState(false)
  const EXTEND_OPTIONS = [15, 30, 60]
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } })
  )
  useEffect(() => { supabase.auth.getUser().then(({ data: u }) => setAuthorId(u?.user?.id)) }, [])
  const isAuthorResolved = authorId === data.author_id
  useEffect(() => {
    getRankingResponses(id).then(({ responses, userRanking }) => {
      setResponses(responses)
      const opts = data.options ?? []
      if (userRanking.length > 0) { setSubmitted(true); setItems(userRanking.map(optId => opts.find(o => o.id === optId)).filter(Boolean)) } else { setItems(opts) }
    })
  }, [id, data.options])
  useEffect(() => {
    const channel = supabase.channel(`ranking_responses:${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ranking_responses', filter: `poll_id=eq.${id}` }, () => {
        getRankingResponses(id).then(({ responses }) => setResponses(responses))
      }).subscribe()
    return () => supabase.removeChannel(channel)
  }, [id])
  useEffect(() => {
    const channel = supabase.channel(`poll_close_ranking:${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'polls', filter: `id=eq.${id}` }, (payload) => {
        if (payload.new?.closed_at) setClosed(true)
      }).subscribe()
    return () => supabase.removeChannel(channel)
  }, [id])
  useEffect(() => { if (duration !== undefined && duration <= 0) setClosed(true) }, [duration])
  const handleClosePoll = async () => {
    await closePoll(id)
    setClosed(true)
    const polls = getLastPolls()
    const p = polls.find(p => p.id === id)
    if (p) saveLastPoll({ ...p, closedAt: new Date().toISOString() })
    setMessage({ message: t('poll.closedByAuthor'), severity: 'info' })
    setConfirmClose(false)
  }
  const handleExtendPoll = async (mins) => { await extendPoll(id, mins); setConfirmExtend(false); setMessage({ message: t('poll.extendSuccess'), severity: 'success' }) }
  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return
    setItems(prev => arrayMove(prev, prev.findIndex(o => o.id === active.id), prev.findIndex(o => o.id === over.id)))
  }
  const handleSubmit = async () => {
    setState(requestStateEnum.pending)
    try {
      await setRankingResponse({ pollId: id, orderedOptionIds: items.map(o => o.id) })
      setSubmitted(true)
      track('poll_voted', { pollId: id, pollType: 'ranking' })
      setState(requestStateEnum.success)
    } catch (error) {
      setMessage({ message: t(`errors.${error.code}`) || error.message, severity: 'error' })
      setState(requestStateEnum.error)
    }
  }
  const opts = data.options ?? []
  const n = opts.length
  const voters = new Set(responses.map(r => r.user_id))
  const scores = Object.fromEntries(opts.map(o => [o.id, 0]))
  voters.forEach(userId => {
    responses.filter(r => r.user_id === userId).sort((a, b) => a.position - b.position)
      .forEach(({ option_id: optionId, position }) => { if (scores[optionId] !== undefined) scores[optionId] += (n - position + 1) })
  })
  const sortedByScore = [...opts].sort((a, b) => scores[b.id] - scores[a.id])
  return (
    <Box component={Paper} width='100%' variant='outlined' elevation={0} sx={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Box component='main' p={2.5} pb={1} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, flexShrink: 0 }}>
        <Stack direction='row' alignItems='flex-start' justifyContent='space-between' gap={1}>
          {data?.title ? <Typography variant='h4' component='h1' fontWeight={700} sx={{ overflow: 'hidden', textOverflow: 'ellipsis', wordBreak: 'break-word', flex: 1 }}>{data.title}</Typography> : <Skeleton variant='text' height={32} width='12ch' />}
          <Stack direction='row' alignItems='center' gap={1}>
            {isAuthorResolved && !closed && (
              <>
                <Tooltip title={t('poll.extendPoll')}><IconButton sx={{ minWidth: 48, minHeight: 48 }} onClick={() => setConfirmExtend(true)}><MoreTime /></IconButton></Tooltip>
                <Tooltip title={t('poll.closePoll')}><IconButton sx={{ minWidth: 48, minHeight: 48 }} onClick={() => setConfirmClose(true)}><CloseVoteIcon /></IconButton></Tooltip>
              </>
            )}
            <ShareMenu setMessage={setMessage} poll={data} options={opts} voteCounts={{}} responses={[]} rankingResponses={responses} />
          </Stack>
        </Stack>
        <CollapsibleDescription text={data?.description} />
        {!closed
          ? <Stack direction='row' alignItems='center' gap={1} flexWrap='wrap'><TimeRemain duration={duration} setDuration={setDuration} date={data?.createdAt?.seconds * 1000} durationMinutes={data?.durationMinutes} />{voters.size > 0 && <Chip label={<Typography variant='caption' fontWeight={600}>{t('poll.rankingVoters', { n: voters.size })}</Typography>} size='small' variant='outlined' />}{data.blind && <Tooltip title={t('poll.blindActive')}><LockOutlined sx={{ fontSize: 16, color: 'text.disabled' }} /></Tooltip>}</Stack>
          : <Typography variant='caption' color='text.secondary'>{t('poll.created', { date: dayjs(data.createdAt.seconds * 1000).format('DD/MM/YYYY HH:mm') })}</Typography>}
      </Box>
      <Box px={2.5} py={2} sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {!closed && !submitted
          ? (
            <>
              <Typography variant='caption' color='text.secondary'>{t('poll.rankingDragHint')}</Typography>
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={items.map(o => o.id)} strategy={verticalListSortingStrategy}>
                  {items.map((opt, i) => <SortableItem key={opt.id} id={opt.id} position={i + 1} title={opt.title} submitted={false} />)}
                </SortableContext>
              </DndContext>
            </>
            )
          : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
              {(submitted && !closed ? items : sortedByScore).map((opt, i) => <SortableItem key={opt.id} id={opt.id} position={i + 1} title={opt.title} submitted />)}
            </Box>
            )}
      </Box>
      <Box px={2.5} pb={2} pt={1} sx={{ flexShrink: 0, borderTop: 1, borderColor: 'divider' }}>
        {!closed
          ? submitted
            ? <Stack direction='row' alignItems='center' justifyContent='space-between'><Typography variant='body2' color='text.secondary'>{t('poll.rankingYours')}</Typography><Button size='small' onClick={() => setSubmitted(false)}>{t('poll.rankingUpdate')}</Button></Stack>
            : <Button variant='contained' fullWidth onClick={handleSubmit} disabled={state === requestStateEnum.pending || items.length === 0}>{t('poll.rankingSubmit')}</Button>
          : <Typography variant='body2' color='text.secondary' align='center'>{t('poll.closed')}</Typography>}
      </Box>
      <LinearProgress variant='indeterminate' sx={{ visibility: state === requestStateEnum.pending ? 'visible' : 'hidden' }} />
      <Dialog open={confirmClose} onClose={() => setConfirmClose(false)} maxWidth='xs' fullWidth>
        <DialogTitle fontWeight={700}>{t('poll.closeConfirmTitle')}</DialogTitle>
        <DialogContent><Typography variant='body2' color='text.secondary'>{t('poll.closeConfirmBody')}</Typography></DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}><Button onClick={() => setConfirmClose(false)}>{t('common.cancel')}</Button><Button variant='contained' color='error' onClick={handleClosePoll}>{t('poll.closePoll')}</Button></DialogActions>
      </Dialog>
      <Dialog open={confirmExtend} onClose={() => setConfirmExtend(false)} maxWidth='xs' fullWidth>
        <DialogTitle fontWeight={700}>{t('poll.extendConfirmTitle')}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Typography variant='body2' color='text.secondary'>{t('poll.extendConfirmBody')}</Typography>
          <Stack direction='row' gap={1}>{EXTEND_OPTIONS.map(m => <Button key={m} variant='outlined' onClick={() => handleExtendPoll(m)} sx={{ flex: 1 }}>+{m}m</Button>)}</Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}><Button onClick={() => setConfirmExtend(false)}>{t('common.cancel')}</Button></DialogActions>
      </Dialog>
    </Box>
  )
}
RankingPoll.propTypes = { data: PropTypes.object.isRequired, id: PropTypes.string.isRequired }

function RatingPoll ({ data, id }) {
  const { t } = useTranslation()
  const { setMessage } = useOutletContext()
  const [responses, setResponses] = useState([])
  const [userResponse, setUserResponse] = useState(null)
  const [hovered, setHovered] = useState(null)
  const [state, setState] = useState(requestStateEnum.none)
  const [duration, setDuration] = useState()
  const [closed, setClosed] = useState(data.closed)
  const [authorId, setAuthorId] = useState(null)
  const [confirmClose, setConfirmClose] = useState(false)
  const [confirmExtend, setConfirmExtend] = useState(false)
  const EXTEND_OPTIONS = [15, 30, 60]
  const scale = data.ratingScale ?? 5
  const isStars = scale === 5
  useEffect(() => { supabase.auth.getUser().then(({ data: u }) => setAuthorId(u?.user?.id)) }, [])
  const isAuthorResolved = authorId === data.author_id
  useEffect(() => {
    getRatingResponses(id).then(({ responses, userResponse }) => { setResponses(responses); setUserResponse(userResponse) })
  }, [id])
  useEffect(() => {
    const channel = supabase.channel(`rating_responses:${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rating_responses', filter: `poll_id=eq.${id}` }, () => {
        getRatingResponses(id).then(({ responses }) => setResponses(responses))
      }).subscribe()
    return () => supabase.removeChannel(channel)
  }, [id])
  useEffect(() => {
    const channel = supabase.channel(`poll_close_rating:${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'polls', filter: `id=eq.${id}` }, (payload) => {
        if (payload.new?.closed_at) setClosed(true)
      }).subscribe()
    return () => supabase.removeChannel(channel)
  }, [id])
  useEffect(() => { if (duration !== undefined && duration <= 0) setClosed(true) }, [duration])
  const handleClosePoll = async () => {
    await closePoll(id); setClosed(true)
    const polls = getLastPolls(); const p = polls.find(p => p.id === id)
    if (p) saveLastPoll({ ...p, closedAt: new Date().toISOString() })
    setMessage({ message: t('poll.closedByAuthor'), severity: 'info' }); setConfirmClose(false)
  }
  const handleExtendPoll = async (mins) => { await extendPoll(id, mins); setConfirmExtend(false); setMessage({ message: t('poll.extendSuccess'), severity: 'success' }) }
  const handleSubmit = async (value) => {
    setState(requestStateEnum.pending)
    try { await setRatingResponse({ pollId: id, value }); setUserResponse(value); track('poll_voted', { pollId: id, pollType: 'rating' }); setState(requestStateEnum.success) } catch (error) { setMessage({ message: t(`errors.${error.code}`) || error.message, severity: 'error' }); setState(requestStateEnum.error) }
  }
  const total = responses.length
  const avg = total > 0 ? (responses.reduce((s, r) => s + r.value, 0) / total).toFixed(1) : null
  const counts = Array.from({ length: scale }, (_, i) => ({ value: i + 1, count: responses.filter(r => r.value === i + 1).length }))
  const maxCount = Math.max(...counts.map(c => c.count), 1)
  return (
    <Box component={Paper} width='100%' variant='outlined' elevation={0} sx={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Box component='main' p={2.5} pb={1} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, flexShrink: 0 }}>
        <Stack direction='row' alignItems='flex-start' justifyContent='space-between' gap={1}>
          {data?.title ? <Typography variant='h4' component='h1' fontWeight={700} sx={{ overflow: 'hidden', textOverflow: 'ellipsis', wordBreak: 'break-word', flex: 1 }}>{data.title}</Typography> : <Skeleton variant='text' height={32} width='12ch' />}
          <Stack direction='row' alignItems='center' gap={1}>
            {isAuthorResolved && !closed && (
              <>
                <Tooltip title={t('poll.extendPoll')}><IconButton sx={{ minWidth: 48, minHeight: 48 }} onClick={() => setConfirmExtend(true)}><MoreTime /></IconButton></Tooltip>
                <Tooltip title={t('poll.closePoll')}><IconButton sx={{ minWidth: 48, minHeight: 48 }} onClick={() => setConfirmClose(true)}><CloseVoteIcon /></IconButton></Tooltip>
              </>
            )}
            <ShareMenu setMessage={setMessage} poll={data} options={[]} voteCounts={{}} responses={[]} ratingResponses={responses} />
          </Stack>
        </Stack>
        <CollapsibleDescription text={data?.description} />
        {!closed
          ? <Stack direction='row' alignItems='center' gap={1} flexWrap='wrap'><TimeRemain duration={duration} setDuration={setDuration} date={data?.createdAt?.seconds * 1000} durationMinutes={data?.durationMinutes} />{data.blind && <Tooltip title={t('poll.blindActive')}><LockOutlined sx={{ fontSize: 16, color: 'text.disabled' }} /></Tooltip>}</Stack>
          : <Typography variant='caption' color='text.secondary'>{t('poll.created', { date: dayjs(data.createdAt.seconds * 1000).format('DD/MM/YYYY HH:mm') })}</Typography>}
      </Box>
      {(userResponse || closed) && total > 0 && (
        <Box px={2.5} py={2} sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          <Stack direction='row' alignItems='center' gap={1}>
            <Typography variant='h5' fontWeight={700}>{avg}</Typography>
            <Typography variant='body2' color='text.secondary'>/ {scale}</Typography>
            <Typography variant='caption' color='text.secondary' sx={{ ml: 'auto' }}>{t('poll.ratingVotes', { n: total })}</Typography>
          </Stack>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
            {[...counts].reverse().map(({ value, count }) => (
              <Stack key={value} direction='row' alignItems='center' gap={1}>
                <Typography variant='caption' sx={{ minWidth: 16, textAlign: 'right', color: 'text.secondary' }}>{value}</Typography>
                <Box sx={{ flex: 1, height: 8, borderRadius: 1, bgcolor: 'action.hover', overflow: 'hidden' }}>
                  <Box sx={{ width: `${(count / maxCount) * 100}%`, height: '100%', borderRadius: 1, bgcolor: value === userResponse ? 'primary.main' : 'text.disabled', transition: 'width 0.4s ease' }} />
                </Box>
                <Typography variant='caption' color='text.secondary' sx={{ minWidth: 24, textAlign: 'right' }}>{count}</Typography>
              </Stack>
            ))}
          </Box>
        </Box>
      )}
      <Box px={2.5} pb={2.5} pt={1} sx={{ flexShrink: 0, borderTop: 1, borderColor: 'divider' }}>
        {!closed
          ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {userResponse && <Typography variant='caption' color='text.secondary'>{t('poll.ratingYours', { value: userResponse })}</Typography>}
              <Stack direction='row' gap={isStars ? 0.5 : 0.75} flexWrap='wrap'>
                {Array.from({ length: scale }, (_, i) => i + 1).map(v => (
                  <Box
                    key={v} onClick={() => handleSubmit(v)} onMouseEnter={() => setHovered(v)} onMouseLeave={() => setHovered(null)}
                    sx={{ cursor: 'pointer', fontSize: isStars ? '2rem' : '1rem', fontWeight: 700, minWidth: isStars ? 40 : 36, minHeight: isStars ? 40 : 36, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: isStars ? '50%' : 1, border: isStars ? 'none' : '1px solid', borderColor: v === userResponse ? 'primary.main' : 'divider', bgcolor: !isStars && v === userResponse ? 'primary.main' : 'transparent', color: !isStars ? (v === userResponse ? 'primary.contrastText' : 'text.primary') : 'inherit', transition: 'all 0.15s ease', transform: (hovered !== null ? v <= hovered : v <= userResponse) && isStars ? 'scale(1.15)' : 'scale(1)' }}
                  >
                    {isStars ? <span style={{ color: (hovered !== null ? v <= hovered : v <= userResponse) ? '#f59e0b' : '#d1d5db' }}>★</span> : v}
                  </Box>
                ))}
              </Stack>
            </Box>
            )
          : <Typography variant='body2' color='text.secondary' align='center'>{t('poll.closed')}</Typography>}
      </Box>
      <LinearProgress variant='indeterminate' sx={{ visibility: state === requestStateEnum.pending ? 'visible' : 'hidden' }} />
      <Dialog open={confirmClose} onClose={() => setConfirmClose(false)} maxWidth='xs' fullWidth>
        <DialogTitle fontWeight={700}>{t('poll.closeConfirmTitle')}</DialogTitle>
        <DialogContent><Typography variant='body2' color='text.secondary'>{t('poll.closeConfirmBody')}</Typography></DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}><Button onClick={() => setConfirmClose(false)}>{t('common.cancel')}</Button><Button variant='contained' color='error' onClick={handleClosePoll}>{t('poll.closePoll')}</Button></DialogActions>
      </Dialog>
      <Dialog open={confirmExtend} onClose={() => setConfirmExtend(false)} maxWidth='xs' fullWidth>
        <DialogTitle fontWeight={700}>{t('poll.extendConfirmTitle')}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Typography variant='body2' color='text.secondary'>{t('poll.extendConfirmBody')}</Typography>
          <Stack direction='row' gap={1}>{EXTEND_OPTIONS.map(m => <Button key={m} variant='outlined' onClick={() => handleExtendPoll(m)} sx={{ flex: 1 }}>+{m}m</Button>)}</Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}><Button onClick={() => setConfirmExtend(false)}>{t('common.cancel')}</Button></DialogActions>
      </Dialog>
    </Box>
  )
}
RatingPoll.propTypes = { data: PropTypes.object.isRequired, id: PropTypes.string.isRequired }

function PollPageWrapper ({ children, lang, t }) {
  return (
    <Stack flex={1} justifyContent='center' alignItems='center' sx={{ flexDirection: { xs: 'column', lg: 'row' }, gap: 2, p: 2, minHeight: 0 }}>
      <Box sx={{ display: { xs: 'none', lg: 'flex' }, maxWidth: 300, width: '100%' }} className='ad-wrapper'><GoogleAd adSlot='3837806330' /></Box>
      <PageWrapper maxWidth='md' sx={{ p: 0, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {children}
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <Chip component={Link} to={`/${lang}/create`} label={t('poll.ctaBtn')} size='small' variant='outlined' clickable icon={<Add fontSize='small' />} sx={{ color: 'text.disabled', borderColor: 'divider', fontSize: '0.7rem' }} />
        </Box>
      </PageWrapper>
      <Box sx={{ display: { xs: 'none', lg: 'flex' }, maxWidth: 300, width: '100%' }} className='ad-wrapper'><GoogleAd adSlot='5542566407' /></Box>
    </Stack>
  )
}
PollPageWrapper.propTypes = { children: PropTypes.node.isRequired, lang: PropTypes.string.isRequired, t: PropTypes.func.isRequired }

export default function Poll () {
  const [data, setData] = useState((useLoaderData()))
  const { t } = useTranslation()
  const { setMessage } = useOutletContext()
  const [state, setState] = useState()
  const [options, setOptions] = useState(data.options ?? [])
  const [option, setOption] = useState(options.find(option => option.voted)?.id || options[0]?.id)
  const [results, setResults] = useState()
  const [duration, setDuration] = useState()
  const { id, lang } = useParams()
  const { voteCounts, applyOptimistic, revertOptimistic, refresh } = useVoteCounts(id, options)
  const scrollRef = useRef(null)
  useEffect(() => { scrollRef.current = document.getElementById('main-content') }, [])
  const { refreshing } = usePullToRefresh(refresh, scrollRef)
  useTitle({ title: data?.title || 'Poll', description: t('poll.voteOn', { title: data?.title || '' }) })
  const [confirmClose, setConfirmClose] = useState(false)
  const [confirmExtend, setConfirmExtend] = useState(false)
  const EXTEND_OPTIONS = [15, 30, 60]

  const handleExtendPoll = async (mins) => {
    await extendPoll(id, mins)
    setData(v => ({ ...v, durationMinutes: v.durationMinutes + mins }))
    setConfirmExtend(false)
    setMessage({ message: t('poll.extendSuccess'), severity: 'success' })
  }
  const handleClosePoll = async () => {
    await closePoll(id)
    setData(v => ({ ...v, closed: true }))
    const polls = getLastPolls(); const p = polls.find(p => p.id === id)
    if (p) saveLastPoll({ ...p, closedAt: new Date().toISOString() })
    setMessage({ message: t('poll.closedByAuthor'), severity: 'info' })
    setConfirmClose(false)
  }
  useEffect(() => {
    const getData = async () => { if (options.find(option => option.voted)?.id === option) { const results = await getResults(id); setResults(() => results) } }
    if (data.closed) getData()
  }, [data, id, option, options])

  const handleSubmit = (event) => {
    setState(requestStateEnum.pending)
    event.preventDefault()
    const selectedOption = new FormData(event.currentTarget).get('radio-buttons-group')
    const lastVote = options.find(option => option.voted)
    applyOptimistic(lastVote?.id, selectedOption)
    setVote({ voteId: selectedOption, pollId: id })
      .then(() => { setOptions(options.map(o => ({ ...o, voted: o.id === selectedOption }))); setOption(selectedOption); track('poll_voted', { pollId: id }); setState(requestStateEnum.success) })
      .catch((error) => { revertOptimistic(lastVote?.id, selectedOption); setMessage({ message: t(`errors.${error.code}`) || error.message, severity: 'error' }); setState(requestStateEnum.error) })
  }

  useEffect(() => {
    if (duration !== undefined && duration <= 0) { setData((value) => ({ ...value, closed: true })); setMessage({ message: t('poll.justClosed'), severity: 'info' }) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duration])

  useEffect(() => {
    if (data?.closed) { !isVoted && setOption('-1') }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])

  const isVoted = useMemo(() => options.some(o => o.voted), [options])
  const totalVotes = useMemo(() => Object.values(voteCounts).reduce((a, b) => a + b, 0), [voteCounts])
  const isQuiz = data.pollType === 'quiz'
  const votedOption = useMemo(() => options.find(o => o.voted), [options])
  const quizResult = useMemo(() => { if (!isQuiz || !isVoted) return null; return votedOption?.is_correct ? 'correct' : 'wrong' }, [isQuiz, isVoted, votedOption])
  const [authorId, setAuthorId] = useState(null)
  useEffect(() => { supabase.auth.getUser().then(({ data: u }) => setAuthorId(u?.user?.id)) }, [])
  const isAuthor = authorId === data.author_id
  const isBlind = data.blind && !data.closed
  const [searchParams] = useSearchParams()
  const paramView = searchParams.get('resultsOnly')?.toLowerCase()
  const VALID_VIEWS = ['vote', 'bars', 'pie']
  const [viewMode, setViewMode] = useState(VALID_VIEWS.includes(paramView) ? paramView : data.closed ? 'bars' : 'vote')
  const [peekResults, setPeekResults] = useState(!isBlind && VALID_VIEWS.includes(paramView) && paramView !== 'vote')

  if (data.pollType === 'word_cloud') return <><Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}><PollPageWrapper lang={lang} t={t}><WordCloudPoll data={data} id={id} /></PollPageWrapper></Box></>
  if (data.pollType === 'rating') return <><Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}><PollPageWrapper lang={lang} t={t}><RatingPoll data={data} id={id} /></PollPageWrapper></Box></>
  if (data.pollType === 'ranking') return <><Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}><PollPageWrapper lang={lang} t={t}><RankingPoll data={data} id={id} /></PollPageWrapper></Box></>

  return (
    <>
      <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
        {refreshing && <Box sx={{ display: 'flex', justifyContent: 'center', py: 1 }}><CircularProgress size={20} /></Box>}
        <Stack flex={1} justifyContent='center' alignItems='center' sx={{ flexDirection: { xs: 'column', lg: 'row' }, gap: 2, p: 2, minHeight: 0 }}>
          <Box sx={{ display: { xs: 'none', lg: 'flex' }, maxWidth: 300, width: '100%' }} className='ad-wrapper'><GoogleAd adSlot='3837806330' /></Box>
          <PageWrapper maxWidth='md' sx={{ p: 0, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <Box component='form' onSubmit={handleSubmit} width='100%' sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
              <Box component={Paper} width='100%' variant='outlined' elevation={0} sx={{ display: 'flex', flexDirection: 'column', maxHeight: 'calc(100dvh - 120px)', overflow: 'hidden' }}>
                <Box component='main' p={2.5} pb={1} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, flexShrink: 0 }}>
                  <Stack direction='row' alignItems='flex-start' justifyContent='space-between' gap={1}>
                    {data?.title ? <Typography variant='h4' component='h1' fontWeight={700} title={data?.title} sx={{ overflow: 'hidden', textOverflow: 'ellipsis', wordBreak: 'break-word', flex: 1 }}>{data?.title}</Typography> : <Skeleton variant='text' height={32} width='12ch' />}
                    <Stack direction='row' alignItems='center' gap={0.5}>
                      {isAuthor && !data?.closed && (
                        <>
                          <Tooltip title={t('poll.extendPoll')}><IconButton sx={{ minWidth: 48, minHeight: 48 }} onClick={() => setConfirmExtend(true)}><MoreTime /></IconButton></Tooltip>
                          <Tooltip title={t('poll.closePoll')}><IconButton sx={{ minWidth: 48, minHeight: 48 }} onClick={() => setConfirmClose(true)}><CloseVoteIcon /></IconButton></Tooltip>
                        </>
                      )}
                      <ShareMenu setMessage={setMessage} poll={data} options={options} voteCounts={voteCounts} />
                    </Stack>
                  </Stack>
                  <CollapsibleDescription text={data?.description} />
                  {!data?.closed
                    ? (
                      <Stack direction='row' alignItems='center' gap={1} flexWrap='wrap'>
                        <TimeRemain duration={duration} setDuration={setDuration} date={data && data?.createdAt?.seconds * 1000} durationMinutes={data?.durationMinutes} />
                        {totalVotes > 0 && !isVoted && !peekResults && !isBlind && <Chip icon={<HowToVote fontSize='small' />} label={<Typography variant='caption' fontWeight={600}>{totalVotes}</Typography>} size='small' variant='outlined' />}
                        {isBlind && <Tooltip title={t('poll.blindActive')}><LockOutlined sx={{ fontSize: 16, color: 'text.disabled' }} /></Tooltip>}
                        {isAuthor && data.deleteDelayMinutes !== null && <Tooltip title={data.deleteDelayMinutes === 0 ? t('poll.deletingSoon') : t('poll.deletingAt', { time: dayjs(data.createdAt.seconds * 1000 + (data.durationMinutes + data.deleteDelayMinutes) * 60000).format('HH:mm') })}><DeleteForeverIcon sx={{ fontSize: 16, color: 'text.disabled' }} /></Tooltip>}
                      </Stack>
                      )
                    : (
                      <Stack direction='row' alignItems='center' gap={1} flexWrap='wrap'>
                        <Typography variant='caption' color='text.secondary'>{t('poll.created', { date: dayjs(data.createdAt.seconds * 1000).format('DD/MM/YYYY HH:mm') })}</Typography>
                        {data.deleteDelayMinutes !== null && <Chip icon={<DeleteForeverIcon fontSize='small' />} label={data.deleteDelayMinutes === 0 ? t('poll.deletingSoon') : t('poll.deletingAt', { time: dayjs(data.createdAt.seconds * 1000 + (data.durationMinutes + data.deleteDelayMinutes) * 60000).format('HH:mm') })} size='small' color='error' variant='outlined' />}
                      </Stack>
                      )}
                </Box>
                <OptionsList poll={{ ...data, id }} options={options} option={option} setOptions={setOptions} handleChange={(event) => setOption(event.target.value)} results={results} id={id} setResults={setResults} voteCounts={isBlind ? {} : voteCounts} onViewChange={(v) => { setViewMode(v); setPeekResults(v !== 'vote') }} forceShowResult={peekResults} isVoted={isVoted} />
                <Box px={2.5} pb={2} pt={1} sx={{ flexShrink: 0, borderTop: 1, borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  {isQuiz && isVoted && quizResult && (
                    <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                      <Typography variant='body2' fontWeight={700} color={quizResult === 'correct' ? 'success.main' : 'error.main'}>{quizResult === 'correct' ? t('poll.quizCorrect') : t('poll.quizWrong')}</Typography>
                      {quizResult === 'wrong' && <Typography variant='caption' color='text.secondary'>{t('poll.quizCorrectWas', { option: options.find(o => o.is_correct)?.title })}</Typography>}
                      {(data?.closed || quizResult) && totalVotes > 0 && <Typography variant='caption' color='text.secondary'>{t('poll.quizScore', { correct: voteCounts[options.find(o => o.is_correct)?.id] ?? 0, total: totalVotes })}</Typography>}
                    </Box>
                  )}
                  {!data?.closed && viewMode === 'vote' && !isQuiz && (
                    <>
                      {!isVoted && Object.values(voteCounts).some(v => v > 0) && !isBlind && <Button size='small' color='inherit' sx={{ color: 'text.secondary' }} onClick={() => { setPeekResults(true); setViewMode('bars') }}>{t('poll.seeResults')}</Button>}
                      <Box sx={{ ml: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0.5 }}>
                        {isVoted && options.find(o => o.voted)?.id === option && <Typography variant='caption' color='text.secondary'>{t('poll.changeVoteHint')}</Typography>}
                        <Button type='submit' variant='contained' color='primary' size='large' sx={{ px: 4, ...(!isVoted && { animation: 'pulse 2s ease-in-out infinite', '@keyframes pulse': { '0%,100%': { boxShadow: '0 0 0 0 rgba(57,73,171,0.5)' }, '50%': { boxShadow: '0 0 0 8px rgba(57,73,171,0)' } } }) }} disabled={!data || (options.find(option => option.voted)?.id === option || state === requestStateEnum.pending)}>
                          {isVoted && options.find(o => o.voted)?.id !== option ? t('poll.changeVote') : t('poll.vote')}
                        </Button>
                      </Box>
                    </>
                  )}
                  {!data?.closed && viewMode === 'vote' && isQuiz && !isVoted && (
                    <Box sx={{ ml: 'auto' }}>
                      <Button type='submit' variant='contained' color='primary' size='large' sx={{ px: 4, animation: 'pulse 2s ease-in-out infinite', '@keyframes pulse': { '0%,100%': { boxShadow: '0 0 0 0 rgba(57,73,171,0.5)' }, '50%': { boxShadow: '0 0 0 8px rgba(57,73,171,0)' } } }} disabled={!data || state === requestStateEnum.pending}>{t('poll.vote')}</Button>
                    </Box>
                  )}
                  {!data?.closed && viewMode !== 'vote' && !isVoted && <Button size='small' color='inherit' sx={{ color: 'text.secondary' }} onClick={() => { setPeekResults(false); setViewMode('vote') }}>{t('poll.backToVote')}</Button>}
                  {data?.closed && <Typography variant='body2' color='text.secondary' align='center' sx={{ width: '100%' }}>{t('poll.closed')}</Typography>}
                </Box>
                <LinearProgress variant='indeterminate' sx={{ visibility: state === requestStateEnum.pending ? 'visible' : 'hidden' }} />
              </Box>
            </Box>
            {(isVoted || data?.closed) && (
              <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                <Chip component={Link} to={`/${lang}/create`} label={t('poll.ctaBtn')} size='small' variant='outlined' clickable icon={<Add fontSize='small' />} sx={{ color: 'text.disabled', borderColor: 'divider', fontSize: '0.7rem' }} />
              </Box>
            )}
          </PageWrapper>
          <Box sx={{ display: { xs: 'none', lg: 'flex' }, maxWidth: 300, width: '100%' }} className='ad-wrapper'><GoogleAd adSlot='5542566407' /></Box>
        </Stack>
      </Box>
      <Dialog open={confirmClose} onClose={() => setConfirmClose(false)} maxWidth='xs' fullWidth>
        <DialogTitle fontWeight={700}>{t('poll.closeConfirmTitle')}</DialogTitle>
        <DialogContent><Typography variant='body2' color='text.secondary'>{t('poll.closeConfirmBody')}</Typography></DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}><Button onClick={() => setConfirmClose(false)}>{t('common.cancel')}</Button><Button variant='contained' color='error' onClick={handleClosePoll}>{t('poll.closePoll')}</Button></DialogActions>
      </Dialog>
      <Dialog open={confirmExtend} onClose={() => setConfirmExtend(false)} maxWidth='xs' fullWidth>
        <DialogTitle fontWeight={700}>{t('poll.extendConfirmTitle')}</DialogTitle>
        <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Typography variant='body2' color='text.secondary'>{t('poll.extendConfirmBody')}</Typography>
          <Stack direction='row' gap={1}>{EXTEND_OPTIONS.map(m => <Button key={m} variant='outlined' onClick={() => handleExtendPoll(m)} sx={{ flex: 1 }}>+{m}m</Button>)}</Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}><Button onClick={() => setConfirmExtend(false)}>{t('common.cancel')}</Button></DialogActions>
      </Dialog>
    </>
  )
}
