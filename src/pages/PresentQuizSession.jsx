import { useLoaderData, useSearchParams } from 'react-router-dom'
import { Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, LinearProgress, Slider, Stack, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material'
import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { Fullscreen, FullscreenExit, QrCode2, NavigateNext, NavigateBefore, EmojiEvents } from '@mui/icons-material'
import { QRCodeCanvas } from 'qrcode.react'
import { setQuizPresenterState, closeQuizSession } from '../supabase/utils'
import { supabase } from '../supabase/init'
import { isPollClosed } from '../utils/utils'
import TimeRemain from '../components/poll/TimeRemain'
import { ZoomableImage } from '../components/ImageLightbox'
import PropTypes from 'prop-types'

const MODES = ['free', 'guided', 'timed', 'results']
const AUTO_TIMER_OPTIONS = [15, 30, 60, 90]

function useFullscreen () {
  const [isFullscreen, setIsFullscreen] = useState(false)
  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', handler)
    return () => document.removeEventListener('fullscreenchange', handler)
  }, [])
  const toggle = () => {
    if (!document.fullscreenElement) { document.documentElement.requestFullscreen() } else { document.exitFullscreen() }
  }
  return { isFullscreen, toggle }
}

function QuestionDistribution ({ question, userVotes, revealed = true }) {
  const opts = question.options ?? []
  const totalVotes = opts.reduce((s, o) => s + Object.values(userVotes).filter(uv => uv[question.id] === o.id).length, 0)
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, width: '100%', maxWidth: 700 }}>
      {opts.map(o => {
        const count = Object.values(userVotes).filter(uv => uv[question.id] === o.id).length
        const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0
        const isCorrect = revealed && o.is_correct
        return (
          <Stack key={o.id} direction='row' alignItems='center' gap={2}>
            <Stack direction='row' alignItems='center' gap={1} sx={{ minWidth: 160, maxWidth: 200 }}>
              {o.image && <Box component='img' src={o.image} sx={{ width: 32, height: 32, borderRadius: 0.5, objectFit: 'cover', flexShrink: 0 }} />}
              <Typography variant='body1' fontWeight={isCorrect ? 700 : 400} color={isCorrect ? 'success.main' : 'text.primary'} noWrap>{o.title}</Typography>
            </Stack>
            <Box sx={{ flex: 1, height: 20, borderRadius: 2, bgcolor: 'action.hover', overflow: 'hidden' }}>
              <Box sx={{ width: `${pct}%`, height: '100%', borderRadius: 2, bgcolor: isCorrect ? 'success.main' : 'primary.main', transition: 'width 0.6s ease' }} />
            </Box>
            <Typography variant='h6' color='text.secondary' sx={{ minWidth: 64, textAlign: 'right' }}>{count} · {pct}%</Typography>
          </Stack>
        )
      })}
    </Box>
  )
}
QuestionDistribution.propTypes = { question: PropTypes.object.isRequired, userVotes: PropTypes.object.isRequired, revealed: PropTypes.bool }

function Leaderboard ({ questions, userVotes }) {
  const scores = useMemo(() => {
    const map = {}
    Object.entries(userVotes).forEach(([userId, votes]) => {
      const correct = questions.filter(q => (q.options ?? []).find(o => o.id === votes[q.id])?.is_correct).length
      map[userId] = correct
    })
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 10)
  }, [questions, userVotes])

  const medals = ['🥇', '🥈', '🥉']
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, width: '100%', maxWidth: 600 }}>
      {scores.map(([userId, score], i) => (
        <Stack key={userId} direction='row' alignItems='center' gap={2}>
          <Typography variant='h4' sx={{ minWidth: 48, textAlign: 'center' }}>{medals[i] ?? `${i + 1}`}</Typography>
          <Typography variant='h5' fontWeight={600} sx={{ flex: 1, fontFamily: 'monospace' }}>#{userId.slice(-4)}</Typography>
          <Typography variant='h5' color='primary.main' fontWeight={700}>{score} / {questions.length}</Typography>
        </Stack>
      ))}
      {scores.length === 0 && <Typography variant='h6' color='text.disabled'>No responses yet</Typography>}
    </Box>
  )
}
Leaderboard.propTypes = { questions: PropTypes.array.isRequired, userVotes: PropTypes.object.isRequired }

export default function PresentQuizSession () {
  const data = useLoaderData()
  const { t } = useTranslation()
  const [searchParams] = useSearchParams()
  const { isFullscreen, toggle: toggleFullscreen } = useFullscreen()

  const questions = useMemo(() => data.questions ?? [], [data.questions])
  const alreadyClosed = isPollClosed(data.createdAt.seconds * 1000, data.durationMinutes, data.closedAt)

  const initialMode = MODES.includes(searchParams.get('mode')) ? searchParams.get('mode') : 'free'
  const [mode, setMode] = useState(initialMode)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [autoTimer, setAutoTimer] = useState(30)
  const [timeLeft, setTimeLeft] = useState(30)
  const [running, setRunning] = useState(false)
  const [showLeaderboard, setShowLeaderboard] = useState(alreadyClosed)
  const [showQr, setShowQr] = useState(false)
  const [duration, setDuration] = useState()
  const [confirmNext, setConfirmNext] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [finished, setFinished] = useState(alreadyClosed)
  const [revealing, setRevealing] = useState(false) // true = showing results before advancing
  const revealTimerRef = useRef(null)

  const timerRef = useRef(null)
  // Single ref for all mutable values read inside the timer interval
  const s = useRef({ currentIndex: 0, autoTimer: 30, questionsLength: questions.length })
  s.current.questionsLength = questions.length

  const lang = localStorage.getItem('i18nextLng')?.slice(0, 2) || 'en'
  const quizUrl = `${window.location.origin}/${lang}/quiz/${data.id}`

  const { userVotes = {} } = data.stats ?? {}
  const currentQuestion = questions[currentIndex]

  const [liveUserVotes, setLiveUserVotes] = useState(userVotes)
  useEffect(() => {
    if (!questions.length) return
    const pollIds = questions.map(q => q.id)
    const channels = pollIds.map(pollId =>
      supabase.channel(`present_votes:${pollId}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'votes', filter: `poll_id=eq.${pollId}` }, async () => {
          const { data: votes } = await supabase.from('votes').select('poll_id, user_id, option_id').in('poll_id', pollIds)
          const map = {}
          votes?.forEach(v => { if (!map[v.user_id]) map[v.user_id] = {}; map[v.user_id][v.poll_id] = v.option_id })
          setLiveUserVotes(map)
        }).subscribe()
    )
    return () => channels.forEach(c => supabase.removeChannel(c))
  }, [questions])

  const liveRespondedCount = useMemo(() =>
    currentQuestion ? Object.values(liveUserVotes).filter(uv => uv[currentQuestion.id]).length : 0
  , [currentQuestion, liveUserVotes])

  const publishState = useCallback(async (index, m) => {
    try { await setQuizPresenterState({ sessionId: data.id, currentIndex: index, mode: m, questionDurationSeconds: s.current.autoTimer }) } catch (_) {}
  }, [data.id])

  const goToRef = useRef(null)
  const goTo = useCallback((index) => {
    s.current.currentIndex = index
    setCurrentIndex(index)
    setTimeLeft(s.current.autoTimer)
    setShowLeaderboard(false)
    setRevealed(false)
    setRevealing(false)
    publishState(index, mode)
  }, [mode, publishState])
  goToRef.current = goTo

  const handleFinishRef = useRef(null)
  const handleFinish = useCallback(async () => {
    s.current.currentIndex = s.current.questionsLength
    setFinished(true)
    setShowLeaderboard(true)
    setRunning(false)
    clearInterval(timerRef.current)
    try { await setQuizPresenterState({ sessionId: data.id, currentIndex: s.current.questionsLength, mode: 'finished', questionDurationSeconds: s.current.autoTimer }) } catch (e) { console.error('setQuizPresenterState failed:', e) }
    try { await closeQuizSession(data.id, questions.map(q => q.id)) } catch (e) { console.error('closeQuizSession failed:', e) }
  }, [data.id, questions])
  handleFinishRef.current = handleFinish

  const handleNextRef = useRef(null)
  const handleNext = () => {
    const next = s.current.currentIndex + 1
    if (next < s.current.questionsLength) {
      goToRef.current(next)
    } else {
      handleFinishRef.current()
    }
  }
  handleNextRef.current = handleNext

  const handleModeChange = (_, v) => {
    if (!v) return
    setMode(v)
    setRunning(false)
    s.current.currentIndex = 0
    setCurrentIndex(0)
    setTimeLeft(s.current.autoTimer)
    setShowLeaderboard(false)
    setFinished(false)
    publishState(0, v)
  }

  useEffect(() => {
    if (mode !== 'timed' || !running || revealing) { clearInterval(timerRef.current); return }
    clearInterval(timerRef.current)
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => prev <= 1 ? 0 : prev - 1)
    }, 1000)
    return () => clearInterval(timerRef.current)
  }, [mode, running, revealing])

  useEffect(() => {
    if (mode !== 'timed' || !running || timeLeft !== 0) return
    // Show results for 3 seconds before advancing
    setRevealed(true)
    setRevealing(true)
    clearTimeout(revealTimerRef.current)
    revealTimerRef.current = setTimeout(() => {
      setRevealing(false)
      setRevealed(false)
      handleNextRef.current()
    }, 3000)
  }, [timeLeft, mode, running]) // eslint-disable-line react-hooks/exhaustive-deps

  const toolbar = (
    <Stack direction='row' alignItems='center' gap={1} flexShrink={0}>
      {!finished && (
        <ToggleButtonGroup
          value={mode} exclusive onChange={handleModeChange} size='small'
          sx={{ '& .MuiToggleButton-root': { px: 1.5, py: 0.5, textTransform: 'none', fontSize: '0.75rem' } }}
        >
          <ToggleButton value='free'>{t('poll.quizPresenterModeFree')}</ToggleButton>
          <ToggleButton value='guided'>{t('poll.quizPresenterModeGuided')}</ToggleButton>
          <ToggleButton value='timed'>{t('poll.quizPresenterModeTimed')}</ToggleButton>
          <ToggleButton value='results'>{t('poll.quizPresenterModeResults')}</ToggleButton>
        </ToggleButtonGroup>
      )}
      <Tooltip title='QR'><IconButton onClick={() => setShowQr(v => !v)} sx={{ color: showQr ? 'primary.main' : 'inherit' }}><QrCode2 /></IconButton></Tooltip>
      <IconButton onClick={toggleFullscreen}>{isFullscreen ? <FullscreenExit /> : <Fullscreen />}</IconButton>
    </Stack>
  )

  if (mode === 'results' || finished) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh', bgcolor: 'background.default', p: { xs: 3, md: 6 }, gap: 4 }}>
        <Stack direction='row' alignItems='flex-start' justifyContent='space-between' gap={2}>
          <Stack gap={1}>
            <Typography variant='h3' fontWeight={700}>{data.title}</Typography>
            <Stack direction='row' gap={1} alignItems='center'>
              {finished
                ? <Chip size='small' variant='outlined' color='error' label={t('poll.closed')} />
                : <TimeRemain duration={duration} setDuration={setDuration} date={data.createdAt.seconds * 1000} durationMinutes={data.durationMinutes} />}
              <Chip size='small' variant='outlined' label={t('poll.quizSessionCompletions', { n: Object.values(liveUserVotes).filter(uv => questions.every(q => uv[q.id])).length })} />
            </Stack>
          </Stack>
          {toolbar}
        </Stack>
        <Stack direction='row' gap={1} sx={{ overflowX: 'auto', pb: 0.5 }}>
          {questions.map((q, i) => (
            <Chip key={q.id} label={`Q${i + 1}`} size='small' variant={currentIndex === i ? 'filled' : 'outlined'} color={currentIndex === i ? 'primary' : 'default'} onClick={() => setCurrentIndex(i)} sx={{ cursor: 'pointer' }} />
          ))}
          <Chip icon={<EmojiEvents fontSize='small' />} label={t('poll.quizPresenterLeaderboard')} size='small' variant={showLeaderboard ? 'filled' : 'outlined'} color={showLeaderboard ? 'primary' : 'default'} onClick={() => setShowLeaderboard(v => !v)} sx={{ cursor: 'pointer' }} />
        </Stack>
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
          {showLeaderboard
            ? <Leaderboard questions={questions} userVotes={liveUserVotes} />
            : currentQuestion && (
              <>
                <Typography variant='h4' fontWeight={700}>{currentQuestion.title}</Typography>
                <QuestionDistribution question={currentQuestion} userVotes={liveUserVotes} />
              </>
            )}
        </Box>
        {showQr && <Box sx={{ position: 'fixed', bottom: 24, right: 24, p: 1.5, bgcolor: '#fff', borderRadius: 3, boxShadow: 8 }}><QRCodeCanvas value={quizUrl} size={160} /></Box>}
      </Box>
    )
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh', bgcolor: 'background.default', p: { xs: 3, md: 6 }, gap: 3 }}>
      <Stack direction='row' alignItems='flex-start' justifyContent='space-between' gap={2}>
        <Stack gap={1}>
          <Typography variant='h4' fontWeight={700}>{data.title}</Typography>
          <Stack direction='row' gap={1} alignItems='center'>
            <TimeRemain duration={duration} setDuration={setDuration} date={data.createdAt.seconds * 1000} durationMinutes={data.durationMinutes} />
            <Chip size='small' variant='outlined' label={`${t('poll.quizPresenterResponded', { n: liveRespondedCount })} ${t('poll.quizPresenterOf', { total: Object.keys(liveUserVotes).length || '?' })}`} />
          </Stack>
        </Stack>
        {toolbar}
      </Stack>

      {mode === 'timed' && !running && (
        <Stack direction='row' alignItems='center' gap={2} sx={{ maxWidth: 400 }}>
          <Typography variant='caption' color='text.secondary' sx={{ flexShrink: 0 }}>{t('poll.quizPresenterAutoTimer')}</Typography>
          <Slider value={autoTimer} min={15} max={90} step={15} marks={AUTO_TIMER_OPTIONS.map(v => ({ value: v, label: `${v}s` }))} onChange={(_, v) => { s.current.autoTimer = v; setAutoTimer(v); setTimeLeft(v) }} size='small' sx={{ flex: 1 }} />
        </Stack>
      )}

      {showLeaderboard
        ? (
          <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
            <Typography variant='h3' fontWeight={700}>{t('poll.quizPresenterLeaderboard')}</Typography>
            <Leaderboard questions={questions} userVotes={liveUserVotes} />
          </Box>
          )
        : currentQuestion && (
          <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3 }}>
            <Stack direction='row' alignItems='center' gap={2}>
              <Typography variant='caption' color='text.secondary' fontWeight={600}>{t('poll.quizSessionProgress', { current: currentIndex + 1, total: questions.length })}</Typography>
              <LinearProgress variant='determinate' value={((currentIndex + 1) / questions.length) * 100} sx={{ flex: 1, borderRadius: 1 }} />
              {mode === 'timed' && running && !revealing && (
                <Chip label={`${timeLeft}s`} size='small' color={timeLeft <= 5 ? 'error' : 'default'} variant='outlined' sx={{ minWidth: 48, fontWeight: 700 }} />
              )}
              {revealing && (
                <Chip label={t('poll.quizPresenterRevealing')} size='small' color='success' variant='filled' sx={{ fontWeight: 700 }} />
              )}
            </Stack>
            {currentQuestion.imageUrl && (
              <ZoomableImage src={currentQuestion.imageUrl} alt={currentQuestion.title} sx={{ maxHeight: 200, borderRadius: 1.5, overflow: 'hidden', alignSelf: 'flex-start' }} />
            )}
            <Typography variant='h3' fontWeight={700} sx={{ lineHeight: 1.2 }}>{currentQuestion.title}</Typography>
            <QuestionDistribution question={currentQuestion} userVotes={liveUserVotes} revealed={revealed} />
            {!revealed && (
              <Button variant='outlined' color='success' onClick={() => setRevealed(true)} sx={{ alignSelf: 'flex-start' }}>
                {t('poll.quizPresenterReveal')}
              </Button>
            )}
          </Box>
        )}

      <Stack direction='row' alignItems='center' justifyContent='space-between'>
        <Stack direction='row' gap={1} alignItems='center'>
          <IconButton onClick={() => { s.current.currentIndex = currentIndex - 1; goToRef.current(currentIndex - 1) }} disabled={currentIndex === 0}><NavigateBefore /></IconButton>
          <IconButton onClick={() => mode === 'timed' ? setConfirmNext(true) : handleNext()} color='primary' disabled={mode === 'free'}><NavigateNext /></IconButton>
          {mode === 'timed' && (
            <Chip
              label={running ? `⏱ ${timeLeft}s` : t('poll.quizPresenterStart')}
              color='primary' variant={running ? 'outlined' : 'filled'}
              onClick={() => { const next = !running; setRunning(next); if (next) publishState(currentIndex, 'timed') }}
              sx={{ cursor: 'pointer', px: 1 }}
            />
          )}
        </Stack>
        <Chip
          icon={<EmojiEvents fontSize='small' />}
          label={t('poll.quizPresenterLeaderboard')}
          variant={showLeaderboard ? 'filled' : 'outlined'}
          color={showLeaderboard ? 'primary' : 'default'}
          onClick={() => setShowLeaderboard(v => !v)}
          sx={{ cursor: 'pointer' }}
        />
      </Stack>

      {showQr && <Box sx={{ position: 'fixed', bottom: 24, right: 24, p: 1.5, bgcolor: '#fff', borderRadius: 3, boxShadow: 8 }}><QRCodeCanvas value={quizUrl} size={160} /></Box>}

      <Dialog open={confirmNext} onClose={() => setConfirmNext(false)} maxWidth='xs' fullWidth>
        <DialogTitle fontWeight={700}>{t('poll.quizPresenterNext')}</DialogTitle>
        <DialogContent>
          <Typography variant='body2' color='text.secondary'>
            {currentIndex + 1 < questions.length
              ? t('poll.quizSessionProgress', { current: currentIndex + 2, total: questions.length })
              : t('poll.quizPresenterFinishConfirm')}
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setConfirmNext(false)}>{t('common.cancel')}</Button>
          <Button variant='contained' onClick={() => { setConfirmNext(false); setRunning(false); handleNext() }}>
            {currentIndex + 1 < questions.length ? t('poll.quizPresenterNext') : t('poll.quizPresenterFinish')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
