import { useLoaderData, useOutletContext, useParams, Link, useNavigate } from 'react-router-dom'
import { Box, Button, Chip, Divider, IconButton, LinearProgress, Paper, Skeleton, Stack, Tooltip, Typography } from '@mui/material'
import { Add, CheckCircle, Cancel, Download, ExpandMore, ExpandLess, Slideshow } from '@mui/icons-material'
import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { setVote, getQuizPresenterState, requestStateEnum } from '../supabase/utils'
import { supabase } from '../supabase/init'
import { track } from '../utils/analytics'
import useTitle from '../hook/useTitle'
import PageWrapper from '../components/PageWrapper'
import TimeRemain from '../components/poll/TimeRemain'
import CollapsibleDescription from '../components/CollapsibleDescription'
import { isPollClosed } from '../utils/utils'
import PropTypes from 'prop-types'
import { ZoomableImage } from '../components/ImageLightbox'
import dayjs from 'dayjs'
import { exportQuizSessionCSV } from '../utils/export'

function QuestionCard ({ question, questionIndex, total, blind, sessionClosed, onAnswer, previousAnswer, timeLeft }) {
  const { t } = useTranslation()
  const previousVote = (question.options ?? []).find(o => o.voted)?.id ?? null
  const [selected, setSelected] = useState(previousVote)
  const [submitted, setSubmitted] = useState(!!previousAnswer)
  const [state, setState] = useState(requestStateEnum.none)
  const { setMessage } = useOutletContext()
  const isCorrect = previousAnswer ? previousAnswer.correct : (question.options ?? []).find(o => o.id === selected)?.is_correct
  const timesUp = timeLeft === 0

  const handleSubmit = async () => {
    if (!selected || timesUp) return
    setState(requestStateEnum.pending)
    try {
      await setVote({ voteId: selected, pollId: question.id })
      track('poll_voted', { pollId: question.id, pollType: 'quiz' })
      setState(requestStateEnum.success)
      setSubmitted(true)
    } catch (error) {
      setMessage({ message: error.message, severity: 'error' })
      setState(requestStateEnum.error)
    }
  }

  const correctOption = (question.options ?? []).find(o => o.is_correct)

  return (
    <Box component={Paper} variant='outlined' elevation={0} sx={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Box p={2.5} pb={1} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <Stack direction='row' alignItems='center' justifyContent='space-between'>
          <Typography variant='caption' color='text.secondary' fontWeight={600}>
            {t('poll.quizSessionProgress', { current: questionIndex + 1, total })}
          </Typography>
          <Stack direction='row' alignItems='center' gap={1}>
            {timeLeft > 0 && <Chip label={`${timeLeft}s`} size='small' color={timeLeft <= 5 ? 'error' : 'default'} variant='outlined' sx={{ minWidth: 44, fontWeight: 700 }} />}
            {timesUp && <Chip label={t('poll.quizSessionTimeUp')} size='small' color='error' variant='filled' sx={{ fontWeight: 700 }} />}
            <LinearProgress variant='determinate' value={((questionIndex + 1) / total) * 100} sx={{ width: 80, borderRadius: 1 }} />
          </Stack>
        </Stack>
        {question.imageUrl && (
          <ZoomableImage
            src={question.imageUrl}
            alt={question.title}
            sx={{ width: '100%', maxHeight: 200, borderRadius: 1.5, border: '1px solid', borderColor: 'divider', overflow: 'hidden' }}
          />
        )}
        <Typography variant='h6' fontWeight={700}>{question.title}</Typography>
        <CollapsibleDescription text={question.description} />
      </Box>

      <Box px={2.5} py={1.5} sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {(question.options ?? []).map(opt => {
          let borderColor = 'divider'
          let bgcolor = 'transparent'
          if (submitted) {
            if (opt.is_correct) { borderColor = 'success.main'; bgcolor = 'success.light' } else if (opt.id === selected && !opt.is_correct) { borderColor = 'error.main'; bgcolor = 'error.light' }
          } else if (opt.id === selected) {
            borderColor = 'primary.main'
          }
          return (
            <Box
              key={opt.id}
              onClick={() => !submitted && setSelected(opt.id)}
              sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 1.5, borderRadius: 1.5, border: '1px solid', borderColor, bgcolor, cursor: submitted ? 'default' : 'pointer', transition: 'all 0.15s ease', '&:hover': !submitted ? { borderColor: 'primary.main' } : {} }}
            >
              {opt.image && <ZoomableImage src={opt.image} alt={opt.title} sx={{ width: 40, height: 40, borderRadius: 0.75, overflow: 'hidden', flexShrink: 0 }} />}
              <Typography variant='body2' sx={{ flex: 1 }}>{opt.title}</Typography>
              {submitted && opt.is_correct && <CheckCircle sx={{ fontSize: 18, color: 'success.main' }} />}
              {submitted && opt.id === selected && !opt.is_correct && <Cancel sx={{ fontSize: 18, color: 'error.main' }} />}
            </Box>
          )
        })}
      </Box>

      <Box px={2.5} pb={2.5} pt={1} sx={{ borderTop: 1, borderColor: 'divider', display: 'flex', flexDirection: 'column', gap: 1 }}>
        {submitted && !blind && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
            <Typography variant='body2' fontWeight={700} color={isCorrect ? 'success.main' : 'error.main'}>
              {isCorrect ? t('poll.quizSessionCorrect') : t('poll.quizSessionWrong')}
            </Typography>
            {!isCorrect && correctOption && (
              <Typography variant='caption' color='text.secondary'>
                {t('poll.quizSessionCorrectWas', { option: correctOption.title })}
              </Typography>
            )}
            {question.explanation && (
              <Typography variant='caption' color='text.secondary'>
                <b>{t('poll.quizSessionExplanation')}:</b> {question.explanation}
              </Typography>
            )}
          </Box>
        )}
        {!submitted
          ? (
            <Button variant='contained' fullWidth onClick={handleSubmit} disabled={!selected || state === requestStateEnum.pending || timesUp}>
              {t('poll.vote')}
            </Button>
            )
          : (
            <Button variant='contained' fullWidth onClick={() => onAnswer(selected, isCorrect)}>
              {questionIndex + 1 < total ? t('poll.quizSessionNext') : t('poll.quizSessionFinish')}
            </Button>
            )}
      </Box>
      <LinearProgress variant='indeterminate' sx={{ visibility: state === requestStateEnum.pending ? 'visible' : 'hidden' }} />
    </Box>
  )
}
QuestionCard.propTypes = {
  question: PropTypes.object.isRequired,
  questionIndex: PropTypes.number.isRequired,
  total: PropTypes.number.isRequired,
  blind: PropTypes.bool.isRequired,
  sessionClosed: PropTypes.bool.isRequired,
  onAnswer: PropTypes.func.isRequired,
  previousAnswer: PropTypes.object,
  timeLeft: PropTypes.number
}

function ScoreScreen ({ score, total, questions, answers, blind, stats, sessionClosed, createdAt, durationMinutes, closedAt, duration, setDuration, title }) {
  const { t } = useTranslation()
  const { lang } = useParams()
  const [expandedQ, setExpandedQ] = useState(null)

  const { completions = 0, userVotes = {} } = stats ?? {}
  const allScores = Object.values(userVotes)
    .filter(uv => questions.every(q => uv[q.id]))
    .map(uv => questions.filter(q => (q.options ?? []).find(o => o.id === uv[q.id])?.is_correct).length)
  const avgScore = allScores.length ? (allScores.reduce((a, b) => a + b, 0) / allScores.length).toFixed(1) : null
  const betterThan = allScores.length > 1 ? Math.round((allScores.filter(s => s < score).length / allScores.length) * 100) : null
  const closeTime = closedAt ? new Date(closedAt) : new Date((createdAt?.seconds * 1000) + (durationMinutes * 60000))

  return (
    <Box component={Paper} variant='outlined' elevation={0} sx={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <Box p={2.5} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Stack direction='row' alignItems='center' justifyContent='space-between' flexWrap='wrap' gap={1}>
          <Typography variant='h5' fontWeight={700}>{t('poll.quizSessionSummary')}</Typography>
          <Stack direction='row' gap={1} alignItems='center' flexWrap='wrap'>
            {completions > 0 && <Chip size='small' variant='outlined' label={t('poll.quizSessionCompletions', { n: completions })} />}
            {!sessionClosed
              ? <TimeRemain duration={duration} setDuration={setDuration} date={createdAt?.seconds * 1000} durationMinutes={durationMinutes} />
              : <Chip size='small' variant='outlined' color='error' label={t('poll.closed')} />}
          </Stack>
        </Stack>
        <Typography variant='caption' color='text.secondary'>
          {t('poll.created', { date: dayjs(createdAt?.seconds * 1000).format('DD/MM/YYYY HH:mm') })}
          {sessionClosed && ` · ${dayjs(closeTime).format('DD/MM/YYYY HH:mm')}`}
        </Typography>

        <Typography variant='h3' fontWeight={700} color={score === total ? 'success.main' : 'primary.main'}>
          {t('poll.quizSessionScore', { correct: score, total })}
        </Typography>
        <LinearProgress variant='determinate' value={(score / total) * 100} sx={{ borderRadius: 1, height: 8 }} />
        <Stack direction='row' gap={2} flexWrap='wrap'>
          {avgScore !== null && <Typography variant='caption' color='text.secondary'>{t('poll.quizSessionAvgScore', { avg: avgScore, total })}</Typography>}
          {betterThan !== null && <Typography variant='caption' color='text.secondary'>{t('poll.quizSessionYourRank', { pct: betterThan })}</Typography>}
        </Stack>

        <Divider />
        <Typography variant='caption' fontWeight={600} color='text.secondary'>{t('poll.quizSessionDistribution')}</Typography>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
          {questions.map((q, i) => {
            const wasCorrect = answers[i]?.correct
            const opts = q.options ?? []
            const totalVotes = opts.reduce((s, o) => s + Object.values(userVotes).filter(uv => uv[q.id] === o.id).length, 0)
            const isExpanded = expandedQ === i
            return (
              <Box key={q.id} sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                <Stack direction='row' alignItems='center' gap={1} sx={{ cursor: 'pointer' }} onClick={() => setExpandedQ(isExpanded ? null : i)}>
                  {!blind && (wasCorrect === true
                    ? <CheckCircle sx={{ fontSize: 14, color: 'success.main', flexShrink: 0 }} />
                    : wasCorrect === false
                      ? <Cancel sx={{ fontSize: 14, color: 'error.main', flexShrink: 0 }} />
                      : <Box sx={{ width: 14, height: 14, borderRadius: '50%', border: '1px solid', borderColor: 'text.disabled', flexShrink: 0 }} />)}
                  <Typography variant='body2' sx={{ flex: 1 }} noWrap>{q.title}</Typography>
                  <IconButton size='small' sx={{ p: 0.25 }}>{isExpanded ? <ExpandLess fontSize='small' /> : <ExpandMore fontSize='small' />}</IconButton>
                </Stack>
                {isExpanded && (
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, pl: 2.5 }}>
                    {opts.map(o => {
                      const count = Object.values(userVotes).filter(uv => uv[q.id] === o.id).length
                      const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0
                      const isUserAnswer = answers[i]?.optionId === o.id
                      return (
                        <Stack key={o.id} direction='row' alignItems='center' gap={1}>
                          <Typography variant='caption' sx={{ minWidth: 120, maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: o.is_correct ? 'success.main' : isUserAnswer ? 'error.main' : 'text.secondary', fontWeight: isUserAnswer || o.is_correct ? 600 : 400 }}>{o.title}</Typography>
                          <Box sx={{ flex: 1, height: 6, borderRadius: 1, bgcolor: 'action.hover', overflow: 'hidden' }}>
                            <Box sx={{ width: `${pct}%`, height: '100%', borderRadius: 1, bgcolor: o.is_correct ? 'success.main' : isUserAnswer ? 'error.main' : 'text.disabled', transition: 'width 0.4s ease' }} />
                          </Box>
                          <Typography variant='caption' color='text.secondary' sx={{ minWidth: 36, textAlign: 'right' }}>{count} · {pct}%</Typography>
                        </Stack>
                      )
                    })}
                  </Box>
                )}
              </Box>
            )
          })}
        </Box>
      </Box>
      <Box px={2.5} pb={2.5} sx={{ borderTop: 1, borderColor: 'divider', pt: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Chip component={Link} to={`/${lang}/create`} label={t('poll.ctaBtn')} size='small' variant='outlined' clickable icon={<Add fontSize='small' />} sx={{ color: 'text.disabled', borderColor: 'divider', fontSize: '0.7rem' }} />
        <Tooltip title={t('poll.quizSessionExportCSV')}>
          <IconButton size='small' onClick={() => exportQuizSessionCSV(title || 'quiz', questions, userVotes)}>
            <Download fontSize='small' />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  )
}
ScoreScreen.propTypes = {
  score: PropTypes.number.isRequired,
  total: PropTypes.number.isRequired,
  questions: PropTypes.array.isRequired,
  answers: PropTypes.array.isRequired,
  blind: PropTypes.bool.isRequired,
  stats: PropTypes.object,
  sessionClosed: PropTypes.bool.isRequired,
  createdAt: PropTypes.object,
  durationMinutes: PropTypes.number,
  closedAt: PropTypes.string,
  duration: PropTypes.number,
  setDuration: PropTypes.func,
  title: PropTypes.string
}

export default function QuizSession () {
  const data = useLoaderData()
  const { t } = useTranslation()
  const { lang } = useParams()
  const navigate = useNavigate()
  const [duration, setDuration] = useState()
  const [authorId, setAuthorId] = useState(null)
  useEffect(() => { supabase.auth.getUser().then(({ data: u }) => setAuthorId(u?.user?.id)) }, [])
  const isAuthor = authorId === data.author_id

  const questions = useMemo(() => data.questions ?? [], [data.questions])
  // Reconstruct progress from voted options already in loader data
  const previousAnswers = questions.map(q => {
    const voted = (q.options ?? []).find(o => o.voted)
    if (!voted) return null
    return { optionId: voted.id, correct: voted.is_correct }
  })
  const firstUnanswered = previousAnswers.findIndex(a => a === null)
  const alreadyDone = firstUnanswered === -1

  const [currentIndex, setCurrentIndex] = useState(alreadyDone ? Math.max(questions.length - 1, 0) : Math.max(firstUnanswered, 0))
  const [answers, setAnswers] = useState(alreadyDone ? previousAnswers : previousAnswers.slice(0, firstUnanswered))
  const [done, setDone] = useState(alreadyDone)
  const [presenterTimeLeft, setPresenterTimeLeft] = useState(null)
  const presenterTimerRef = useRef(null)
  const sessionClosed = done || isPollClosed(data.createdAt.seconds * 1000, data.durationMinutes, data.closedAt)
  const finish = () => setDone(true)

  const startPresenterTimer = useCallback((state) => {
    if (state?.mode !== 'timed' || !state.question_started_at || !state.question_duration_seconds) return
    const elapsed = Math.floor((Date.now() - new Date(state.question_started_at).getTime()) / 1000)
    const remaining = Math.max(0, state.question_duration_seconds - elapsed)
    setPresenterTimeLeft(remaining)
    clearInterval(presenterTimerRef.current)
    if (remaining > 0) {
      presenterTimerRef.current = setInterval(() => {
        setPresenterTimeLeft(prev => {
          if (prev <= 1) { clearInterval(presenterTimerRef.current); return 0 }
          return prev - 1
        })
      }, 1000)
    }
  }, [])

  useTitle({ title: data.title || 'Quiz', description: t('poll.voteOn', { title: data.title || '' }) })

  // Listen for presenter state changes (timed mode sync + finish)
  useEffect(() => {
    if (alreadyDone) return
    getQuizPresenterState(data.id).then(state => {
      if (state?.mode === 'finished') { finish(); return }
      if ((state?.mode === 'timed' || state?.mode === 'guided') && state.current_index > currentIndex) {
        setCurrentIndex(state.current_index)
        setAnswers(prev => {
          const next = [...prev]
          for (let i = prev.length; i < state.current_index; i++) next.push(null)
          return next
        })
      }
      startPresenterTimer(state)
    })
    const presenterChannel = supabase.channel(`presenter:${data.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'quiz_presenter_state', filter: `session_id=eq.${data.id}` }, (payload) => {
        const { mode: newMode, current_index: newIndex } = payload.new ?? {}
        if (newMode === 'finished') { finish(); return }
        if (newMode === 'timed' || newMode === 'guided') {
          setCurrentIndex(newIndex)
          setAnswers(prev => {
            const next = [...prev]
            for (let i = prev.length; i < newIndex; i++) next.push(null)
            return next
          })
          if (newIndex >= data.questions.length) setDone(true)
          startPresenterTimer(payload.new)
        }
      }).subscribe()

    // Listen for session closed_at being set (presenter finished)
    const sessionChannel = supabase.channel(`session_close:${data.id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'quiz_sessions', filter: `id=eq.${data.id}` }, (payload) => {
        if (payload.new?.closed_at) finish()
      }).subscribe()

    return () => { supabase.removeChannel(presenterChannel); supabase.removeChannel(sessionChannel); clearInterval(presenterTimerRef.current) }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- effect intentionally scoped to session ID; startPresenterTimer/finish are stable callbacks
  }, [data.id])

  const handleAnswer = (optionId, correct) => {
    setAnswers(prev => {
      const next = [...prev]
      next[currentIndex] = { optionId, correct }
      return next
    })
    if (currentIndex + 1 >= data.questions.length) {
      setDone(true)
    } else {
      setCurrentIndex(i => i + 1)
    }
  }

  const score = answers.filter(a => a?.correct).length
  const participated = answers.some(a => a !== null)

  if (!questions.length) {
    return (
      <Stack flex={1} justifyContent='center' alignItems='center' sx={{ p: 2 }}>
        <Paper variant='outlined' elevation={0} sx={{ p: 3 }}>
          <Typography variant='body2' color='text.secondary' align='center'>No questions found.</Typography>
        </Paper>
      </Stack>
    )
  }

  return (
    <Stack flex={1} justifyContent='center' alignItems='center' sx={{ p: 2 }}>
      <PageWrapper maxWidth='sm' sx={{ p: 0, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {!done && (
          <Stack direction='row' alignItems='center' justifyContent='space-between' px={0.5}>
            <Stack direction='row' alignItems='center' gap={1} sx={{ flex: 1, minWidth: 0 }}>
              {data.title ? <Typography variant='subtitle2' fontWeight={700} noWrap sx={{ flex: 1 }}>{data.title}</Typography> : <Skeleton width='12ch' />}
              {sessionClosed
                ? <Chip size='small' variant='outlined' color='error' label={t('poll.closed')} />
                : <TimeRemain duration={duration} setDuration={setDuration} date={data.createdAt.seconds * 1000} durationMinutes={data.durationMinutes} />}
            </Stack>
            {isAuthor && (
              <Tooltip title={t('poll.quizPresenterMode')}>
                <IconButton size='small' onClick={() => navigate(`/present-quiz/${data.id}`)} sx={{ ml: 1 }}>
                  <Slideshow fontSize='small' />
                </IconButton>
              </Tooltip>
            )}
          </Stack>
        )}
        {done
          ? participated
            ? <ScoreScreen score={score} total={data.questions.length} questions={data.questions} answers={answers} blind={data.blind} stats={data.stats} sessionClosed={sessionClosed} createdAt={data.createdAt} durationMinutes={data.durationMinutes} closedAt={data.closedAt} duration={duration} setDuration={setDuration} title={data.title} />
            : (
              <Box component={Paper} variant='outlined' elevation={0} p={3} sx={{ display: 'flex', flexDirection: 'column', gap: 1, alignItems: 'center' }}>
                <Typography variant='h6' fontWeight={700}>{t('poll.quizSessionDidNotParticipate')}</Typography>
                <Typography variant='body2' color='text.secondary' align='center'>{t('poll.quizSessionDidNotParticipateDesc')}</Typography>
                <Chip component={Link} to={`/${lang}/create`} label={t('poll.ctaBtn')} size='small' variant='outlined' clickable icon={<Add fontSize='small' />} sx={{ mt: 1, color: 'text.disabled', borderColor: 'divider', fontSize: '0.7rem' }} />
              </Box>
              )
          : (
            <QuestionCard
              key={currentIndex}
              question={data.questions[currentIndex]}
              questionIndex={currentIndex}
              total={data.questions.length}
              blind={data.blind}
              sessionClosed={sessionClosed}
              onAnswer={handleAnswer}
              previousAnswer={answers[currentIndex] ?? null}
              timeLeft={presenterTimeLeft}
            />
            )}
        {!done && (
          <Box sx={{ display: 'flex', justifyContent: 'center' }}>
            <Chip component={Link} to={`/${lang}/create`} label={t('poll.ctaBtn')} size='small' variant='outlined' clickable icon={<Add fontSize='small' />} sx={{ color: 'text.disabled', borderColor: 'divider', fontSize: '0.7rem' }} />
          </Box>
        )}
      </PageWrapper>
    </Stack>
  )
}
