import { Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, LinearProgress, Slider, Stack, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material'
import { EmojiEvents, Fullscreen, FullscreenExit, NavigateBefore, NavigateNext, QrCode2 } from '@mui/icons-material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { QRCodeCanvas } from 'qrcode.react'
import useFullscreen from '../../../hook/useFullscreen'
import TimeRemain from '../TimeRemain'
import { ZoomableImage } from '../../ImageLightbox'
import { QuestionDistribution, Leaderboard } from './QuizPresenterWidgets'
import PropTypes from 'prop-types'

const MODES = ['free', 'guided', 'timed', 'results']
const AUTO_TIMER_OPTIONS = [15, 30, 60, 90]

export default function PresentQuizActive ({
  data, questions, liveUserVotes, currentIndex, timeLeft, running, autoTimer, revealing,
  mode, onModeChange, onNext, onPrev, onToggleRun, onAutoTimerChange,
  confirmNext, setConfirmNext, quizUrl
}) {
  const { t } = useTranslation()
  const { isFullscreen, toggle: toggleFullscreen } = useFullscreen()
  const [showLeaderboard, setShowLeaderboard] = useState(false)
  const [revealed, setRevealed] = useState(false)
  const [showQr, setShowQr] = useState(false)
  const [duration, setDuration] = useState()

  const currentQuestion = questions[currentIndex]
  const liveRespondedCount = currentQuestion
    ? Object.values(liveUserVotes).filter(uv => uv[currentQuestion.id]).length
    : 0

  const toolbar = (
    <Stack direction='row' alignItems='center' gap={1} flexShrink={0}>
      <ToggleButtonGroup
        value={mode} exclusive onChange={onModeChange} size='small'
        sx={{ '& .MuiToggleButton-root': { px: 1.5, py: 0.5, textTransform: 'none', fontSize: '0.75rem' } }}
      >
        {MODES.map(m => (
          <ToggleButton key={m} value={m}>{t(`poll.quizPresenterMode${m.charAt(0).toUpperCase() + m.slice(1)}`)}</ToggleButton>
        ))}
      </ToggleButtonGroup>
      <Tooltip title={t('present.qrTooltip')}><IconButton onClick={() => setShowQr(v => !v)} sx={{ color: showQr ? 'primary.main' : 'inherit' }}><QrCode2 /></IconButton></Tooltip>
      <IconButton onClick={toggleFullscreen}>{isFullscreen ? <FullscreenExit /> : <Fullscreen />}</IconButton>
    </Stack>
  )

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
          <Slider value={autoTimer} min={15} max={90} step={15} marks={AUTO_TIMER_OPTIONS.map(v => ({ value: v, label: `${v}s` }))} onChange={(_, v) => onAutoTimerChange(v)} size='small' sx={{ flex: 1 }} />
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
          <IconButton onClick={onPrev} disabled={currentIndex === 0}><NavigateBefore /></IconButton>
          <IconButton onClick={() => mode === 'timed' ? setConfirmNext(true) : onNext()} color='primary' disabled={mode === 'free'}><NavigateNext /></IconButton>
          {mode === 'timed' && (
            <Chip
              label={running ? `⏱ ${timeLeft}s` : t('poll.quizPresenterStart')}
              color='primary' variant={running ? 'outlined' : 'filled'}
              onClick={onToggleRun}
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
          <Button variant='contained' onClick={() => { setConfirmNext(false); onNext() }}>
            {currentIndex + 1 < questions.length ? t('poll.quizPresenterNext') : t('poll.quizPresenterFinish')}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

PresentQuizActive.propTypes = {
  data: PropTypes.object.isRequired,
  questions: PropTypes.array.isRequired,
  liveUserVotes: PropTypes.object.isRequired,
  currentIndex: PropTypes.number.isRequired,
  timeLeft: PropTypes.number.isRequired,
  running: PropTypes.bool.isRequired,
  autoTimer: PropTypes.number.isRequired,
  revealing: PropTypes.bool.isRequired,
  mode: PropTypes.string.isRequired,
  onModeChange: PropTypes.func.isRequired,
  onNext: PropTypes.func.isRequired,
  onPrev: PropTypes.func.isRequired,
  onToggleRun: PropTypes.func.isRequired,
  onAutoTimerChange: PropTypes.func.isRequired,
  confirmNext: PropTypes.bool.isRequired,
  setConfirmNext: PropTypes.func.isRequired,
  quizUrl: PropTypes.string.isRequired
}
