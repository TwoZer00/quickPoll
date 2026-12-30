import { Box, Chip, IconButton, Stack, Tooltip, Typography } from '@mui/material'
import { Fullscreen, FullscreenExit, QrCode2 } from '@mui/icons-material'
import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useTransition, animated } from '@react-spring/web'
import usePollLifecycle from '../../../hook/usePollLifecycle'
import useFullscreen from '../../../hook/useFullscreen'
import useTableChannel from '../../../hook/useTableChannel'
import { getRankingResponses } from '../../../supabase/utils'
import { computeBordaScores, computeRankingInsights, computeRankingOptionStats } from '../../../utils/utils'
import TimeRemain from '../TimeRemain'
import CollapsibleDescription from '../../CollapsibleDescription'
import DraggableQr from './DraggableQr'
import { RANKING_MEDAL_COLORS } from '../../../const/Const'
import PropTypes from 'prop-types'

export default function PresentRanking ({ data, id }) {
  const { t, i18n } = useTranslation()
  const [responses, setResponses] = useState([])
  const { closed, setClosed, durationMinutes } = usePollLifecycle(id, data)
  const { isFullscreen, toggle: toggleFullscreen } = useFullscreen()
  const [showQr, setShowQr] = useState(false)
  const [qrKey, setQrKey] = useState(0)
  const lang = i18n.language?.slice(0, 2) || 'en'
  const pollUrl = `${window.location.origin}/${lang}/poll/${id}`
  const opts = data.options ?? []

  useEffect(() => {
    getRankingResponses(id).then(({ responses: r }) => setResponses(r)).catch(() => {})
  }, [id])

  useTableChannel('ranking_responses', id, () => getRankingResponses(id).then(({ responses: r }) => setResponses(r)).catch(() => {}))

  const voters = new Set(responses.map(r => r.user_id))
  const scores = computeBordaScores(opts, responses)
  const sortedByScore = [...opts].sort((a, b) => scores[b.id] - scores[a.id])
  const insights = closed && voters.size > 0 ? computeRankingInsights(opts, responses, []) : null
  const consensusKey = insights ? `poll.rankingConsensus${insights.consensusLevel.charAt(0).toUpperCase() + insights.consensusLevel.slice(1)}` : null
  const optionStats = voters.size > 0 ? computeRankingOptionStats(opts, responses) : null

  const itemHeight = Math.min(Math.floor((isFullscreen ? window.innerHeight * 0.7 : 480) / Math.max(opts.length, 1)), voters.size > 0 ? 96 : 80)

  const transitions = useTransition(
    sortedByScore.map((opt, i) => ({ ...opt, y: i * (itemHeight + 12) })),
    {
      key: opt => opt.id,
      from: { opacity: 0, transform: 'translateX(-16px)' },
      enter: ({ y }) => ({ opacity: 1, transform: `translateY(${y}px)` }),
      update: ({ y }) => ({ transform: `translateY(${y}px)` }),
      config: { tension: 220, friction: 28 }
    }
  )

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh', bgcolor: 'background.default', p: { xs: 3, md: 6 }, gap: 4 }}>
      <Stack direction='row' alignItems='flex-start' justifyContent='space-between' gap={2}>
        <Stack gap={1.5} flex={1}>
          <Typography variant='h3' fontWeight={700} sx={{ wordBreak: 'break-word', lineHeight: 1.2 }}>{data.title}</Typography>
          {data.description && <CollapsibleDescription text={data.description} />}
          <Stack direction='row' alignItems='center' gap={1}>
            {!closed
              ? <TimeRemain createdAtMs={data.createdAt?.seconds * 1000} durationMinutes={durationMinutes} onExpire={() => setClosed(true)} />
              : <Typography variant='caption' color='text.secondary'>{t('poll.closed')}</Typography>}
            {voters.size > 0 && <Chip label={<Typography variant='caption' fontWeight={600}>{t('poll.rankingVoters', { n: voters.size })}</Typography>} size='small' variant='outlined' />}
            {consensusKey && (
              <Chip
                label={<Typography variant='caption' fontWeight={600}>{t(consensusKey)}</Typography>}
                size='small' variant='outlined'
                color={insights.consensusLevel === 'high' ? 'success' : insights.consensusLevel === 'medium' ? 'warning' : 'default'}
              />
            )}
          </Stack>
        </Stack>
        <Stack direction='row' alignItems='center' gap={1} flexShrink={0}>
          <Tooltip title={t('present.qrTooltip')} placement='bottom'>
            <IconButton onClick={() => { setShowQr(v => !v); setQrKey(k => k + 1) }} sx={{ minWidth: 48, minHeight: 48, color: showQr ? 'primary.main' : 'inherit' }}><QrCode2 /></IconButton>
          </Tooltip>
          <IconButton onClick={toggleFullscreen} sx={{ minWidth: 48, minHeight: 48 }}>
            {isFullscreen ? <FullscreenExit /> : <Fullscreen />}
          </IconButton>
        </Stack>
      </Stack>

      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Box sx={{ position: 'relative', width: '100%', maxWidth: 760, minHeight: opts.length * (itemHeight + 12) }}>
          {voters.size === 0
            ? <Typography variant='h6' color='text.disabled'>{t('poll.noVotesYet')}</Typography>
            : transitions((style, opt, _, i) => (
              <animated.div key={opt.id} style={{ position: 'absolute', width: '100%', ...style }}>
                <Stack
                  direction='row' alignItems='center' gap={3}
                  sx={{ height: itemHeight, px: 3, borderRadius: 2, bgcolor: 'background.paper', border: '1px solid', borderColor: i < 3 ? RANKING_MEDAL_COLORS[i] : 'divider', borderLeftWidth: i < 3 ? 4 : 1 }}
                >
                  <Typography
                    variant='h4' fontWeight={900}
                    sx={{ minWidth: 48, textAlign: 'center', color: i < 3 ? RANKING_MEDAL_COLORS[i] : 'text.disabled', lineHeight: 1 }}
                  >
                    {i + 1}
                  </Typography>
                  <Box sx={{ width: '1px', height: '50%', bgcolor: 'divider' }} />
                  <Box sx={{ flex: 1, overflow: 'hidden' }}>
                    <Typography variant='h5' fontWeight={600} sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {opt.title}
                    </Typography>
                    {optionStats?.[opt.id] && (
                      <Stack direction='row' gap={1.5}>
                        <Typography variant='body2' color='text.secondary'>{t('poll.rankingFirstChoice', { n: optionStats[opt.id].firstChoiceCount })}</Typography>
                        <Typography variant='body2' color='text.disabled'>·</Typography>
                        <Typography variant='body2' color='text.secondary'>{t('poll.rankingAvgPos', { n: optionStats[opt.id].avgPosition })}</Typography>
                      </Stack>
                    )}
                  </Box>
                </Stack>
              </animated.div>
            ))}
          {showQr && <DraggableQr key={qrKey} url={pollUrl} />}
        </Box>
      </Box>
    </Box>
  )
}
PresentRanking.propTypes = { data: PropTypes.object.isRequired, id: PropTypes.string.isRequired }
