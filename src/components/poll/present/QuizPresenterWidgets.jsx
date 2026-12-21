import { Box, Stack, Typography } from '@mui/material'
import PropTypes from 'prop-types'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'

export function QuestionDistribution ({ question, userVotes, revealed = true }) {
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

export function Leaderboard ({ questions, userVotes }) {
  const { t } = useTranslation()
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
      {scores.length === 0 && <Typography variant='h6' color='text.disabled'>{t('poll.quizNoResponses')}</Typography>}
    </Box>
  )
}
Leaderboard.propTypes = { questions: PropTypes.array.isRequired, userVotes: PropTypes.object.isRequired }
