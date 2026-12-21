import { Box, Button, LinearProgress, Link as MuiLink, Paper, Skeleton, Stack, Typography } from '@mui/material'
import { OpenInNew } from '@mui/icons-material'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getRatingResponses, setRatingResponse } from '../../../supabase/utils'
import { REQUEST_STATE } from '../../../const/Const'
import { track } from '../../../utils/analytics'
import usePollClosed from '../../../hook/usePollClosed'
import useTableChannel from '../../../hook/useTableChannel'
import TimeRemain from '../TimeRemain'
import GoogleAd from '../../GoogleAd'
import PropTypes from 'prop-types'
import dayjs from 'dayjs'

export default function EmbedRating ({ data, id }) {
  const { t, i18n } = useTranslation()
  const [responses, setResponses] = useState([])
  const [userResponse, setUserResponse] = useState(null)
  const [hovered, setHovered] = useState(null)
  const [state, setState] = useState(REQUEST_STATE.none)
  const [duration, setDuration] = useState()
  const [closed, setClosed] = usePollClosed(id, data.closed)
  const [message, setMessage] = useState()
  const scale = data.ratingScale ?? 5
  const isStars = scale === 5
  const pollUrl = `${window.location.origin}/${i18n.language?.slice(0, 2) || 'en'}/poll/${id}`

  useEffect(() => {
    getRatingResponses(id).then(({ responses: r, userResponse: ur }) => { setResponses(r); setUserResponse(ur) })
  }, [id])

  useTableChannel('rating_responses', id, () => getRatingResponses(id).then(({ responses: r }) => setResponses(r)))

  useEffect(() => { if (duration !== undefined && duration <= 0) setClosed(true) }, [duration]) // eslint-disable-line react-hooks/exhaustive-deps -- setClosed is stable; only react to duration hitting 0

  const handleSubmit = async (value) => {
    setState(REQUEST_STATE.pending)
    try {
      await setRatingResponse({ pollId: id, value })
      setUserResponse(value)
      track('poll_voted', { pollId: id, pollType: 'rating', embed: true })
      setState(REQUEST_STATE.success)
    } catch (error) {
      setMessage(t(`errors.${error.code}`) || error.message)
      setState(REQUEST_STATE.error)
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
        <LinearProgress variant='indeterminate' sx={{ visibility: state === REQUEST_STATE.pending ? 'visible' : 'hidden' }} />
      </Box>
      <Box className='ad-wrapper'><GoogleAd adSlot='3837806330' /></Box>
    </Stack>
  )
}
EmbedRating.propTypes = { data: PropTypes.object.isRequired, id: PropTypes.string.isRequired }
