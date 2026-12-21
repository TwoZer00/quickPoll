import { Box, Chip, IconButton, Stack, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material'
import { EmojiEvents, Fullscreen, FullscreenExit, QrCode2 } from '@mui/icons-material'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { QRCodeCanvas } from 'qrcode.react'
import useFullscreen from '../../../hook/useFullscreen'
import TimeRemain from '../TimeRemain'
import { QuestionDistribution, Leaderboard } from './QuizPresenterWidgets'
import PropTypes from 'prop-types'

const MODES = ['free', 'guided', 'timed', 'results']

export default function PresentQuizResults ({ data, questions, liveUserVotes, finished, mode, onModeChange, quizUrl }) {
  const { t } = useTranslation()
  const { isFullscreen, toggle: toggleFullscreen } = useFullscreen()
  const [currentIndex, setCurrentIndex] = useState(0)
  const [showLeaderboard, setShowLeaderboard] = useState(finished)
  const [showQr, setShowQr] = useState(false)
  const [duration, setDuration] = useState()

  const currentQuestion = questions[currentIndex]
  const completions = Object.values(liveUserVotes).filter(uv => questions.every(q => uv[q.id])).length

  const toolbar = (
    <Stack direction='row' alignItems='center' gap={1} flexShrink={0}>
      {!finished && (
        <ToggleButtonGroup
          value={mode} exclusive onChange={onModeChange} size='small'
          sx={{ '& .MuiToggleButton-root': { px: 1.5, py: 0.5, textTransform: 'none', fontSize: '0.75rem' } }}
        >
          {MODES.filter(m => m !== 'results').map(m => (
            <ToggleButton key={m} value={m}>{t(`poll.quizPresenterMode${m.charAt(0).toUpperCase() + m.slice(1)}`)}</ToggleButton>
          ))}
          <ToggleButton value='results'>{t('poll.quizPresenterModeResults')}</ToggleButton>
        </ToggleButtonGroup>
      )}
      <Tooltip title={t('present.qrTooltip')}><IconButton onClick={() => setShowQr(v => !v)} sx={{ color: showQr ? 'primary.main' : 'inherit' }}><QrCode2 /></IconButton></Tooltip>
      <IconButton onClick={toggleFullscreen}>{isFullscreen ? <FullscreenExit /> : <Fullscreen />}</IconButton>
    </Stack>
  )

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh', bgcolor: 'background.default', p: { xs: 3, md: 6 }, gap: 4 }}>
      <Stack direction='row' alignItems='flex-start' justifyContent='space-between' gap={2}>
        <Stack gap={1}>
          <Typography variant='h3' fontWeight={700}>{data.title}</Typography>
          <Stack direction='row' gap={1} alignItems='center'>
            {finished
              ? <Chip size='small' variant='outlined' color='error' label={t('poll.closed')} />
              : <TimeRemain duration={duration} setDuration={setDuration} date={data.createdAt.seconds * 1000} durationMinutes={data.durationMinutes} />}
            <Chip size='small' variant='outlined' label={t('poll.quizSessionCompletions', { n: completions })} />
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

PresentQuizResults.propTypes = {
  data: PropTypes.object.isRequired,
  questions: PropTypes.array.isRequired,
  liveUserVotes: PropTypes.object.isRequired,
  finished: PropTypes.bool.isRequired,
  mode: PropTypes.string.isRequired,
  onModeChange: PropTypes.func.isRequired,
  quizUrl: PropTypes.string.isRequired
}
