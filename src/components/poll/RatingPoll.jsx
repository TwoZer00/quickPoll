import { Box, IconButton, LinearProgress, Paper, Skeleton, Stack, Tooltip, Typography } from '@mui/material'
import { LockOutlined, MoreTime } from '@mui/icons-material'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getRatingResponses, setRatingResponse } from '../../supabase/utils'
import { REQUEST_STATE } from '../../const/Const'
import { track } from '../../utils/analytics'
import { exportRatingCSV } from '../../utils/export'
import PropTypes from 'prop-types'
import dayjs from 'dayjs'
import usePollClosed from '../../hook/usePollClosed'
import usePollControls from '../../hook/usePollControls'
import useCurrentUserId from '../../hook/useCurrentUserId'
import useTableChannel from '../../hook/useTableChannel'
import CollapsibleDescription from '../CollapsibleDescription'
import TimeRemain from './TimeRemain'
import ShareMenu from './ShareMenu'
import PollControlDialogs from './PollControlDialogs'
import CloseVoteIcon from './CloseVoteIcon'

export default function RatingPoll ({ data, id, setMessage }) {
  const { t } = useTranslation()
  const [responses, setResponses] = useState([])
  const [userResponse, setUserResponse] = useState(null)
  const [hovered, setHovered] = useState(null)
  const [state, setState] = useState(REQUEST_STATE.none)
  const [duration, setDuration] = useState()
  const [durationMinutes, setDurationMinutes] = useState(data.durationMinutes)
  const [closed, setClosed] = usePollClosed(id, data.closed)
  const authorId = useCurrentUserId()
  const isAuthorResolved = authorId === data.author_id
  const controls = usePollControls(id, { onClose: () => setClosed(true), onExtend: (mins) => setDurationMinutes(v => v + mins), setMessage })
  const scale = data.ratingScale ?? 5
  const isStars = scale === 5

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
      track('poll_voted', { pollId: id, pollType: 'rating' })
      setState(REQUEST_STATE.success)
    } catch (error) {
      setMessage({ message: t(`errors.${error.code}`) || error.message, severity: 'error' })
      setState(REQUEST_STATE.error)
    }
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
                <Tooltip title={t('poll.extendPoll')}><IconButton sx={{ minWidth: 48, minHeight: 48 }} onClick={() => controls.setConfirmExtend(true)}><MoreTime /></IconButton></Tooltip>
                <Tooltip title={t('poll.closePoll')}><IconButton sx={{ minWidth: 48, minHeight: 48 }} onClick={() => controls.setConfirmClose(true)}><CloseVoteIcon /></IconButton></Tooltip>
              </>
            )}
            <ShareMenu
              setMessage={setMessage} poll={data}
              hasData={responses.length > 0}
              getExportData={() => exportRatingCSV(data?.title || 'poll', responses, data.ratingScale ?? 5)}
            />
          </Stack>
        </Stack>
        <CollapsibleDescription text={data?.description} />
        {!closed
          ? <Stack direction='row' alignItems='center' gap={1} flexWrap='wrap'><TimeRemain setDuration={setDuration} date={data?.createdAt?.seconds * 1000} durationMinutes={durationMinutes} />{data.blind && <Tooltip title={t('poll.blindActive')}><LockOutlined sx={{ fontSize: 16, color: 'text.disabled' }} /></Tooltip>}</Stack>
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
              <Stack
                direction='row' gap={isStars ? 0.5 : 0.75} flexWrap='wrap'
                role='radiogroup'
                aria-label={isStars ? t('poll.ratingStarsLabel', { scale }) : t('poll.ratingNpsLabel', { scale })}
              >
                {Array.from({ length: scale }, (_, i) => i + 1).map(v => (
                  <Box
                    key={v}
                    component='button'
                    type='button'
                    role='radio'
                    aria-checked={v === userResponse}
                    aria-label={isStars ? t('poll.ratingStarN', { n: v }) : String(v)}
                    onClick={() => handleSubmit(v)}
                    onMouseEnter={() => setHovered(v)}
                    onMouseLeave={() => setHovered(null)}
                    disabled={state === REQUEST_STATE.pending}
                    sx={{ cursor: 'pointer', fontSize: isStars ? '2rem' : '1rem', fontWeight: 700, minWidth: isStars ? 40 : 36, minHeight: isStars ? 40 : 36, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: isStars ? '50%' : 1, border: isStars ? 'none' : '1px solid', borderColor: v === userResponse ? 'primary.main' : 'divider', bgcolor: !isStars && v === userResponse ? 'primary.main' : 'transparent', color: !isStars ? (v === userResponse ? 'primary.contrastText' : 'text.primary') : 'inherit', transition: 'all 0.15s ease', transform: (hovered !== null ? v <= hovered : v <= userResponse) && isStars ? 'scale(1.15)' : 'scale(1)', background: isStars ? 'none' : undefined }}
                  >
                    {isStars ? <span aria-hidden='true' style={{ color: (hovered !== null ? v <= hovered : v <= userResponse) ? '#f59e0b' : '#d1d5db' }}>★</span> : v}
                  </Box>
                ))}
              </Stack>
            </Box>
            )
          : <Typography variant='body2' color='text.secondary' align='center'>{t('poll.closed')}</Typography>}
      </Box>
      <LinearProgress variant='indeterminate' sx={{ visibility: state === REQUEST_STATE.pending ? 'visible' : 'hidden' }} />
      <PollControlDialogs
        confirmClose={controls.confirmClose} onCancelClose={() => controls.setConfirmClose(false)} onConfirmClose={controls.handleClosePoll}
        confirmExtend={controls.confirmExtend} onCancelExtend={() => controls.setConfirmExtend(false)} onConfirmExtend={controls.handleExtendPoll}
      />
    </Box>
  )
}
RatingPoll.propTypes = { data: PropTypes.object.isRequired, id: PropTypes.string.isRequired, setMessage: PropTypes.func.isRequired }
