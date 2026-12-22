import { useLoaderData, useSearchParams } from 'react-router-dom'
import { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { setQuizPresenterState, closeQuizSession } from '../supabase/utils'
import useLiveQuizVotes from '../hook/useLiveQuizVotes'
import { isPollClosed } from '../utils/utils'
import PresentQuizResults from '../components/poll/present/PresentQuizResults'
import PresentQuizActive from '../components/poll/present/PresentQuizActive'

const MODES = ['free', 'guided', 'timed', 'results']

export default function PresentQuizSession () {
  const data = useLoaderData()
  const { i18n } = useTranslation()
  const [searchParams] = useSearchParams()

  const questions = useMemo(() => data.questions ?? [], [data.questions])
  const alreadyClosed = isPollClosed(data.createdAt.seconds * 1000, data.durationMinutes, data.closedAt)

  const initialMode = MODES.includes(searchParams.get('mode')) ? searchParams.get('mode') : 'free'
  const [mode, setMode] = useState(initialMode)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [autoTimer, setAutoTimer] = useState(30)
  const [timeLeft, setTimeLeft] = useState(30)
  const [running, setRunning] = useState(false)
  const [finished, setFinished] = useState(alreadyClosed)
  const [revealing, setRevealing] = useState(false)
  const [confirmNext, setConfirmNext] = useState(false)

  const timerRef = useRef(null)
  const revealTimerRef = useRef(null)
  const s = useRef({ currentIndex: 0, autoTimer: 30, questionsLength: questions.length })
  s.current.questionsLength = questions.length

  // Reading i18n.language directly is intentional: PresentLayout has no /:lang route param,
  // so useParams() is unavailable here. i18n is already initialized at this point.
  const lang = i18n.language?.slice(0, 2) || 'en'
  const quizUrl = `${window.location.origin}/${lang}/quiz/${data.id}`

  const { userVotes = {} } = data.stats ?? {}
  const pollIds = questions.map(q => q.id)
  const liveUserVotes = useLiveQuizVotes(pollIds, userVotes)

  const publishState = useCallback(async (index, m) => {
    try { await setQuizPresenterState({ sessionId: data.id, currentIndex: index, mode: m, questionDurationSeconds: s.current.autoTimer }) } catch (_) {}
  }, [data.id])

  const handleFinishRef = useRef(null)
  const handleFinish = useCallback(async () => {
    s.current.currentIndex = s.current.questionsLength
    setFinished(true)
    setRunning(false)
    clearInterval(timerRef.current)
    try { await setQuizPresenterState({ sessionId: data.id, currentIndex: s.current.questionsLength, mode: 'finished', questionDurationSeconds: s.current.autoTimer }) } catch (_) {}
    try { await closeQuizSession(data.id, questions.map(q => q.id)) } catch (_) {}
  }, [data.id, questions])
  handleFinishRef.current = handleFinish

  const goToRef = useRef(null)
  const goTo = useCallback((index) => {
    s.current.currentIndex = index
    setCurrentIndex(index)
    setTimeLeft(s.current.autoTimer)
    setRevealing(false)
    publishState(index, mode)
  }, [mode, publishState])
  goToRef.current = goTo

  const handleNextRef = useRef(null)
  const handleNext = () => {
    const next = s.current.currentIndex + 1
    if (next < s.current.questionsLength) goToRef.current(next)
    else handleFinishRef.current()
  }
  handleNextRef.current = handleNext

  const handleModeChange = (_, v) => {
    if (!v) return
    setMode(v)
    setRunning(false)
    s.current.currentIndex = 0
    setCurrentIndex(0)
    setTimeLeft(s.current.autoTimer)
    setFinished(false)
    publishState(0, v)
  }

  const handleAutoTimerChange = (v) => {
    s.current.autoTimer = v
    setAutoTimer(v)
    setTimeLeft(v)
  }

  const handleToggleRun = () => {
    const next = !running
    setRunning(next)
    if (next) publishState(currentIndex, 'timed')
  }

  const handlePrev = () => {
    s.current.currentIndex = currentIndex - 1
    goToRef.current(currentIndex - 1)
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
    setRevealing(true)
    clearTimeout(revealTimerRef.current)
    revealTimerRef.current = setTimeout(() => {
      setRevealing(false)
      handleNextRef.current()
    }, 3000)
  }, [timeLeft, mode, running]) // eslint-disable-line react-hooks/exhaustive-deps -- handleNextRef.current is a stable ref; adding it would cause spurious re-runs

  if (mode === 'results' || finished) {
    return (
      <PresentQuizResults
        data={data}
        questions={questions}
        liveUserVotes={liveUserVotes}
        finished={finished}
        mode={mode}
        onModeChange={handleModeChange}
        quizUrl={quizUrl}
      />
    )
  }

  return (
    <PresentQuizActive
      data={data}
      questions={questions}
      liveUserVotes={liveUserVotes}
      currentIndex={currentIndex}
      timeLeft={timeLeft}
      running={running}
      autoTimer={autoTimer}
      revealing={revealing}
      mode={mode}
      onModeChange={handleModeChange}
      onNext={handleNext}
      onPrev={handlePrev}
      onToggleRun={handleToggleRun}
      onAutoTimerChange={handleAutoTimerChange}
      confirmNext={confirmNext}
      setConfirmNext={setConfirmNext}
      quizUrl={quizUrl}
    />
  )
}
