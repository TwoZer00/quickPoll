import { useLoaderData, useParams } from 'react-router-dom'
import { Box, Button, LinearProgress, Link as MuiLink, Paper, Skeleton, Stack, TextField, Typography } from '@mui/material'
import { useEffect, useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { getResults, setVote, getWordResponses, setWordResponse, getRatingResponses, setRatingResponse, getRankingResponses, setRankingResponse, requestStateEnum } from '../supabase/utils'
import { DndContext, closestCenter, PointerSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import dayjs from 'dayjs'
import GoogleAd from '../components/GoogleAd'
import useTitle from '../hook/useTitle'
import OptionsList, { useVoteCounts } from '../components/poll/OptionsList'
import TimeRemain from '../components/poll/TimeRemain'
import WordCloudView from '../components/charts/WordCloudView'
import CollapsibleDescription from '../components/CollapsibleDescription'
import { OpenInNew } from '@mui/icons-material'
import { track } from '../utils/analytics'
import { supabase } from '../supabase/init'
import PropTypes from 'prop-types'

function EmbedWordCloud ({ data, id }) {
  const { t, i18n } = useTranslation()
  const [responses, setResponses] = useState([])
  const [userResponse, setUserResponse] = useState(null)
  const [input, setInput] = useState('')
  const [state, setState] = useState(requestStateEnum.none)
  const [duration, setDuration] = useState()
  const [closed, setClosed] = useState(data.closed)
  const [message, setMessage] = useState()
  const pollUrl = `${window.location.origin}/${i18n.language?.slice(0, 2) || 'en'}/poll/${id}`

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

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!input.trim()) return
    setState(requestStateEnum.pending)
    try {
      await setWordResponse({ pollId: id, response: input.trim() })
      setUserResponse(input.trim())
      track('poll_voted', { pollId: id, pollType: 'word_cloud', embed: true })
      setState(requestStateEnum.success)
    } catch (error) {
      setMessage(t(`errors.${error.code}`) || error.message)
      setState(requestStateEnum.error)
    }
  }

  return (
    <Stack sx={{ p: 1.5, gap: 1.5, minHeight: '100dvh', bgcolor: 'background.default' }}>
      <Box component={Paper} variant='outlined' elevation={0} sx={{ overflow: 'hidden' }}>
        <Box p={2} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Stack direction='row' alignItems='flex-start' justifyContent='space-between' gap={1}>
            {data?.title
              ? <Typography variant='h6' component='h1' fontWeight={700} sx={{ wordBreak: 'break-word' }}>{data.title}</Typography>
              : <Skeleton variant='text' height={28} width='60%' />}
            {data?.description && <CollapsibleDescription text={data.description} />}
            <MuiLink href={pollUrl} target='_blank' rel='noreferrer' underline='none' flexShrink={0}>
              <Button size='small' endIcon={<OpenInNew fontSize='small' />} sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>
                QuickPoll
              </Button>
            </MuiLink>
          </Stack>
          {!closed
            ? <TimeRemain duration={duration} setDuration={setDuration} date={data?.createdAt?.seconds * 1000} durationMinutes={data?.durationMinutes} />
            : <Typography variant='caption' color='text.secondary'>{t('poll.created', { date: dayjs(data.createdAt.seconds * 1000).format('DD/MM/YYYY HH:mm') })}</Typography>}
          <Box sx={{ height: 200 }}>
            {responses.length > 0
              ? <WordCloudView responses={responses} />
              : <Typography variant='body2' color='text.disabled' align='center' sx={{ py: 4 }}>{t('poll.noVotesYet')}</Typography>}
          </Box>
          {!closed
            ? (
              <Box component='form' onSubmit={handleSubmit} display='flex' gap={1}>
                <TextField
                  size='small' fullWidth value={input}
                  onChange={e => setInput(e.target.value)}
                  placeholder={t('poll.wordCloudPlaceholder')}
                  inputProps={{ maxLength: 50 }}
                  disabled={state === requestStateEnum.pending}
                />
                <Button type='submit' variant='contained' size='small' disabled={!input.trim() || state === requestStateEnum.pending}>
                  {userResponse ? t('poll.wordCloudUpdate') : t('poll.wordCloudSend')}
                </Button>
              </Box>
              )
            : <Typography variant='body2' color='text.secondary' align='center'>{t('poll.closed')}</Typography>}
          {message && <Typography variant='caption' color='error'>{message}</Typography>}
        </Box>
        <LinearProgress variant='indeterminate' sx={{ visibility: state === requestStateEnum.pending ? 'visible' : 'hidden' }} />
      </Box>
      <Box className='ad-wrapper'><GoogleAd adSlot='3837806330' /></Box>
    </Stack>
  )
}

EmbedWordCloud.propTypes = {
  data: PropTypes.object.isRequired,
  id: PropTypes.string.isRequired
}

function EmbedMultipleChoice ({ data: initialData, id, isQuiz = false }) {
  const { t, i18n } = useTranslation()
  const [data, setData] = useState(initialData)
  const [state, setState] = useState()
  const [options, setOptions] = useState(initialData.options)
  const [option, setOption] = useState(options.find(o => o.voted)?.id || options[0]?.id)
  const [results, setResults] = useState()
  const [duration, setDuration] = useState()
  const [message, setMessage] = useState()
  const { voteCounts, applyOptimistic, revertOptimistic } = useVoteCounts(id, options)
  const pollUrl = `${window.location.origin}/${i18n.language?.slice(0, 2) || 'en'}/poll/${id}`
  const isVoted = useMemo(() => options.some(o => o.voted), [options])
  const votedOption = useMemo(() => options.find(o => o.voted), [options])
  const quizResult = useMemo(() => {
    if (!isQuiz || !isVoted) return null
    return votedOption?.is_correct ? 'correct' : 'wrong'
  }, [isQuiz, isVoted, votedOption])

  useEffect(() => {
    if (data.closed && options.find(o => o.voted)?.id === option) {
      getResults(id).then(setResults)
    }
  }, [data, id, option, options])

  const handleSubmit = (event) => {
    setState(requestStateEnum.pending)
    event.preventDefault()
    const selectedOption = new FormData(event.currentTarget).get('radio-buttons-group')
    const lastVote = options.find(o => o.voted)
    applyOptimistic(lastVote?.id, selectedOption)
    setVote({ voteId: selectedOption, pollId: id })
      .then(() => {
        setOptions(options.map(o => ({ ...o, voted: o.id === selectedOption })))
        setOption(selectedOption)
        track('poll_voted', { pollId: id, embed: true })
        setMessage({ text: t('poll.vote'), severity: 'success' })
        setState(requestStateEnum.success)
      }).catch((error) => {
        revertOptimistic(lastVote?.id, selectedOption)
        setMessage({ text: t(`errors.${error.code}`) || error.message, severity: 'error' })
        setState(requestStateEnum.error)
      })
  }

  useEffect(() => { if (duration !== undefined && duration <= 0) setData(v => ({ ...v, closed: true })) }, [duration])
  useEffect(() => { if (data?.closed && !isVoted) setOption('-1') }, [data]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const channel = supabase.channel(`poll_close:${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'polls', filter: `id=eq.${id}` }, (payload) => {
        if (payload.new?.closed_at) setData(v => ({ ...v, closed: true }))
      })
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [id])

  const isBlind = data.blind && !data.closed

  return (
    <Stack sx={{ p: 1.5, gap: 1.5, minHeight: '100dvh', bgcolor: 'background.default' }}>
      <Box component={Paper} variant='outlined' elevation={0} sx={{ overflow: 'hidden' }}>
        <Box component='form' onSubmit={handleSubmit}>
          <Box component='main' p={2} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <Stack direction='row' alignItems='flex-start' justifyContent='space-between' gap={1}>
              {data?.title
                ? <Typography variant='h6' component='h1' fontWeight={700} sx={{ wordBreak: 'break-word' }}>{data.title}</Typography>
                : <Skeleton variant='text' height={28} width='60%' />}
              <MuiLink href={pollUrl} target='_blank' rel='noreferrer' underline='none' flexShrink={0}>
                <Button size='small' endIcon={<OpenInNew fontSize='small' />} sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>QuickPoll</Button>
              </MuiLink>
            </Stack>
            {!data?.closed
              ? <TimeRemain duration={duration} setDuration={setDuration} date={data?.createdAt?.seconds * 1000} durationMinutes={data?.durationMinutes} />
              : <Typography variant='caption' color='text.secondary'>{t('poll.created', { date: dayjs(data.createdAt.seconds * 1000).format('DD/MM/YYYY HH:mm') })}</Typography>}
            <OptionsList poll={{ ...data, id }} options={options} option={option} setOptions={setOptions} handleChange={(e) => setOption(e.target.value)} results={results} id={id} setResults={setResults} voteCounts={isBlind ? {} : voteCounts} />
            {isQuiz && isVoted && quizResult && (
              <Box>
                <Typography variant='body2' fontWeight={700} color={quizResult === 'correct' ? 'success.main' : 'error.main'}>
                  {quizResult === 'correct' ? t('poll.quizCorrect') : t('poll.quizWrong')}
                </Typography>
                {quizResult === 'wrong' && (
                  <Typography variant='caption' color='text.secondary'>
                    {t('poll.quizCorrectWas', { option: options.find(o => o.is_correct)?.title })}
                  </Typography>
                )}
              </Box>
            )}
            {!data?.closed && !isQuiz && (
              <Button
                type='submit' variant='contained' size='large' sx={{ alignSelf: 'end', px: 4 }}
                disabled={!data || options.find(o => o.voted)?.id === option || state === requestStateEnum.pending}
              >
                {t('poll.vote')}
              </Button>
            )}
            {!data?.closed && isQuiz && !isVoted && (
              <Button
                type='submit' variant='contained' size='large' sx={{ alignSelf: 'end', px: 4 }}
                disabled={!data || state === requestStateEnum.pending}
              >
                {t('poll.vote')}
              </Button>
            )}
            {data?.closed && <Typography variant='body2' color='text.secondary' align='center'>{t('poll.closed')}</Typography>}
            {message && <Typography variant='caption' color={message.severity === 'error' ? 'error' : 'success.main'}>{message.text}</Typography>}
          </Box>
          <LinearProgress variant='indeterminate' sx={{ visibility: state === requestStateEnum.pending ? 'visible' : 'hidden' }} />
        </Box>
      </Box>
      <Box className='ad-wrapper'><GoogleAd adSlot='3837806330' /></Box>
    </Stack>
  )
}

EmbedMultipleChoice.propTypes = {
  data: PropTypes.object.isRequired,
  id: PropTypes.string.isRequired,
  isQuiz: PropTypes.bool
}

function EmbedRating ({ data, id }) {
  const { t, i18n } = useTranslation()
  const [responses, setResponses] = useState([])
  const [userResponse, setUserResponse] = useState(null)
  const [hovered, setHovered] = useState(null)
  const [state, setState] = useState(requestStateEnum.none)
  const [duration, setDuration] = useState()
  const [closed, setClosed] = useState(data.closed)
  const [message, setMessage] = useState()
  const scale = data.ratingScale ?? 5
  const isStars = scale === 5
  const pollUrl = `${window.location.origin}/${i18n.language?.slice(0, 2) || 'en'}/poll/${id}`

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

  useEffect(() => { if (duration !== undefined && duration <= 0) setClosed(true) }, [duration])

  const handleSubmit = async (value) => {
    setState(requestStateEnum.pending)
    try {
      await setRatingResponse({ pollId: id, value })
      setUserResponse(value)
      track('poll_voted', { pollId: id, pollType: 'rating', embed: true })
      setState(requestStateEnum.success)
    } catch (error) {
      setMessage(t(`errors.${error.code}`) || error.message)
      setState(requestStateEnum.error)
    }
  }

  const total = responses.length
  const avg = total > 0 ? (responses.reduce((s, r) => s + r.value, 0) / total).toFixed(1) : null
  const counts = Array.from({ length: scale }, (_, i) => ({ value: i + 1, count: responses.filter(r => r.value === i + 1).length }))
  const maxCount = Math.max(...counts.map(c => c.count), 1)

  return (
    <Stack sx={{ p: 1.5, gap: 1.5, minHeight: '100dvh', bgcolor: 'background.default' }}>
      <Box component={Paper} variant='outlined' elevation={0} sx={{ overflow: 'hidden' }}>
        <Box p={2} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Stack direction='row' alignItems='flex-start' justifyContent='space-between' gap={1}>
            {data?.title
              ? <Typography variant='h6' component='h1' fontWeight={700} sx={{ wordBreak: 'break-word' }}>{data.title}</Typography>
              : <Skeleton variant='text' height={28} width='60%' />}
            <MuiLink href={pollUrl} target='_blank' rel='noreferrer' underline='none' flexShrink={0}>
              <Button size='small' endIcon={<OpenInNew fontSize='small' />} sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>QuickPoll</Button>
            </MuiLink>
          </Stack>
          {!closed
            ? <TimeRemain duration={duration} setDuration={setDuration} date={data?.createdAt?.seconds * 1000} durationMinutes={data?.durationMinutes} />
            : <Typography variant='caption' color='text.secondary'>{t('poll.created', { date: dayjs(data.createdAt.seconds * 1000).format('DD/MM/YYYY HH:mm') })}</Typography>}
          {(userResponse || closed) && avg && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
              <Stack direction='row' alignItems='center' gap={1}>
                <Typography variant='h6' fontWeight={700}>{avg}</Typography>
                <Typography variant='caption' color='text.secondary'>/ {scale} · {t('poll.ratingVotes', { n: total })}</Typography>
              </Stack>
              {[...counts].reverse().map(({ value, count }) => (
                <Stack key={value} direction='row' alignItems='center' gap={1}>
                  <Typography variant='caption' sx={{ minWidth: 14, color: 'text.secondary' }}>{value}</Typography>
                  <Box sx={{ flex: 1, height: 6, borderRadius: 1, bgcolor: 'action.hover', overflow: 'hidden' }}>
                    <Box sx={{ width: `${(count / maxCount) * 100}%`, height: '100%', borderRadius: 1, bgcolor: value === userResponse ? 'primary.main' : 'text.disabled', transition: 'width 0.4s ease' }} />
                  </Box>
                  <Typography variant='caption' color='text.secondary' sx={{ minWidth: 20, textAlign: 'right' }}>{count}</Typography>
                </Stack>
              ))}
            </Box>
          )}
          {!closed
            ? (
              <Stack direction='row' gap={isStars ? 0.5 : 0.75} flexWrap='wrap'>
                {Array.from({ length: scale }, (_, i) => i + 1).map(v => (
                  <Box
                    key={v} onClick={() => handleSubmit(v)}
                    onMouseEnter={() => setHovered(v)} onMouseLeave={() => setHovered(null)}
                    sx={{ cursor: 'pointer', fontSize: isStars ? '1.75rem' : '0.9rem', fontWeight: 700, minWidth: isStars ? 36 : 32, minHeight: isStars ? 36 : 32, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: isStars ? '50%' : 1, border: isStars ? 'none' : '1px solid', borderColor: v === userResponse ? 'primary.main' : 'divider', bgcolor: !isStars && v === userResponse ? 'primary.main' : 'transparent', color: !isStars ? (v === userResponse ? 'primary.contrastText' : 'text.primary') : 'inherit', transition: 'all 0.15s ease', transform: (hovered !== null ? v <= hovered : v <= userResponse) && isStars ? 'scale(1.15)' : 'scale(1)' }}
                  >
                    {isStars ? <span style={{ color: (hovered !== null ? v <= hovered : v <= userResponse) ? '#f59e0b' : '#d1d5db' }}>★</span> : v}
                  </Box>
                ))}
              </Stack>
              )
            : <Typography variant='body2' color='text.secondary' align='center'>{t('poll.closed')}</Typography>}
          {message && <Typography variant='caption' color='error'>{message}</Typography>}
        </Box>
        <LinearProgress variant='indeterminate' sx={{ visibility: state === requestStateEnum.pending ? 'visible' : 'hidden' }} />
      </Box>
      <Box className='ad-wrapper'><GoogleAd adSlot='3837806330' /></Box>
    </Stack>
  )
}

EmbedRating.propTypes = { data: PropTypes.object.isRequired, id: PropTypes.string.isRequired }

function EmbedSortableItem ({ id, position, title }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
  return (
    <Box
      ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : 'auto' }}
      sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1, borderRadius: 1.5, border: '1px solid', borderColor: isDragging ? 'primary.main' : 'divider', bgcolor: isDragging ? 'action.selected' : 'background.paper', cursor: 'grab', userSelect: 'none' }}
      {...attributes} {...listeners}
    >
      <Typography variant='caption' fontWeight={700} sx={{ minWidth: 18, color: 'primary.main' }}>{position}</Typography>
      <Typography variant='body2' sx={{ flex: 1 }}>{title}</Typography>
      <Box sx={{ color: 'text.disabled' }}>⠿</Box>
    </Box>
  )
}

EmbedSortableItem.propTypes = { id: PropTypes.string.isRequired, position: PropTypes.number.isRequired, title: PropTypes.string.isRequired }

function EmbedRanking ({ data, id }) {
  const { t, i18n } = useTranslation()
  const [items, setItems] = useState([])
  const [submitted, setSubmitted] = useState(false)
  const [state, setState] = useState(requestStateEnum.none)
  const [duration, setDuration] = useState()
  const [closed, setClosed] = useState(data.closed)
  const [message, setMessage] = useState()
  const pollUrl = `${window.location.origin}/${i18n.language?.slice(0, 2) || 'en'}/poll/${id}`

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } })
  )

  useEffect(() => {
    getRankingResponses(id).then(({ userRanking }) => {
      if (userRanking.length > 0) {
        setSubmitted(true)
        setItems(userRanking.map(optId => data.options.find(o => o.id === optId)).filter(Boolean))
      } else {
        setItems(data.options ?? [])
      }
    })
  }, [id, data.options])

  useEffect(() => { if (duration !== undefined && duration <= 0) setClosed(true) }, [duration])

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return
    setItems(prev => arrayMove(prev, prev.findIndex(o => o.id === active.id), prev.findIndex(o => o.id === over.id)))
  }

  const handleSubmit = async () => {
    setState(requestStateEnum.pending)
    try {
      await setRankingResponse({ pollId: id, orderedOptionIds: items.map(o => o.id) })
      setSubmitted(true)
      track('poll_voted', { pollId: id, pollType: 'ranking', embed: true })
      setState(requestStateEnum.success)
    } catch (error) {
      setMessage(t(`errors.${error.code}`) || error.message)
      setState(requestStateEnum.error)
    }
  }

  return (
    <Stack sx={{ p: 1.5, gap: 1.5, minHeight: '100dvh', bgcolor: 'background.default' }}>
      <Box component={Paper} variant='outlined' elevation={0} sx={{ overflow: 'hidden' }}>
        <Box p={2} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          <Stack direction='row' alignItems='flex-start' justifyContent='space-between' gap={1}>
            {data?.title
              ? <Typography variant='h6' component='h1' fontWeight={700} sx={{ wordBreak: 'break-word' }}>{data.title}</Typography>
              : <Skeleton variant='text' height={28} width='60%' />}
            <MuiLink href={pollUrl} target='_blank' rel='noreferrer' underline='none' flexShrink={0}>
              <Button size='small' endIcon={<OpenInNew fontSize='small' />} sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>QuickPoll</Button>
            </MuiLink>
          </Stack>
          {!closed
            ? <TimeRemain duration={duration} setDuration={setDuration} date={data?.createdAt?.seconds * 1000} durationMinutes={data?.durationMinutes} />
            : <Typography variant='caption' color='text.secondary'>{t('poll.created', { date: dayjs(data.createdAt.seconds * 1000).format('DD/MM/YYYY HH:mm') })}</Typography>}
          {!closed && !submitted
            ? (
              <>
                <Typography variant='caption' color='text.secondary'>{t('poll.rankingDragHint')}</Typography>
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                  <SortableContext items={items.map(o => o.id)} strategy={verticalListSortingStrategy}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
                      {items.map((opt, i) => <EmbedSortableItem key={opt.id} id={opt.id} position={i + 1} title={opt.title} />)}
                    </Box>
                  </SortableContext>
                </DndContext>
                <Button variant='contained' onClick={handleSubmit} disabled={state === requestStateEnum.pending}>{t('poll.rankingSubmit')}</Button>
              </>
              )
            : (
              <>
                {items.map((opt, i) => (
                  <Stack key={opt.id} direction='row' alignItems='center' gap={1} sx={{ p: 1, borderRadius: 1.5, border: '1px solid', borderColor: 'divider' }}>
                    <Typography variant='caption' fontWeight={700} color='primary.main'>{i + 1}</Typography>
                    <Typography variant='body2'>{opt.title}</Typography>
                  </Stack>
                ))}
                {!closed && <Button size='small' onClick={() => setSubmitted(false)}>{t('poll.rankingUpdate')}</Button>}
              </>
              )}
          {closed && <Typography variant='body2' color='text.secondary' align='center'>{t('poll.closed')}</Typography>}
          {message && <Typography variant='caption' color='error'>{message}</Typography>}
        </Box>
        <LinearProgress variant='indeterminate' sx={{ visibility: state === requestStateEnum.pending ? 'visible' : 'hidden' }} />
      </Box>
      <Box className='ad-wrapper'><GoogleAd adSlot='3837806330' /></Box>
    </Stack>
  )
}

EmbedRanking.propTypes = { data: PropTypes.object.isRequired, id: PropTypes.string.isRequired }

export default function EmbedPoll () {
  const data = useLoaderData()
  const { id } = useParams()
  useTitle({ title: `QuickPoll - ${data?.title}`, description: `Vote on: ${data?.title}` })
  if (data.pollType === 'word_cloud') return <EmbedWordCloud data={data} id={id} />
  if (data.pollType === 'rating') return <EmbedRating data={data} id={id} />
  if (data.pollType === 'ranking') return <EmbedRanking data={data} id={id} />
  if (data.pollType === 'quiz') return <EmbedMultipleChoice data={data} id={id} isQuiz />
  return <EmbedMultipleChoice data={data} id={id} />
}
