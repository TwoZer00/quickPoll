import { Box, Button, Chip, IconButton, LinearProgress, Paper, Skeleton, Stack, Tooltip, Typography } from '@mui/material'
import { LockOutlined, MoreTime } from '@mui/icons-material'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getRankingResponses, setRankingResponse } from '../../supabase/utils'
import { RANKING_MEDAL_COLORS, REQUEST_STATE } from '../../const/Const'
import { computeBordaScores, computeRankingInsights, computeRankingOptionStats } from '../../utils/utils'
import { track } from '../../utils/analytics'
import { exportRankingCSV } from '../../utils/export'
import { DndContext, closestCenter, PointerSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable'
import PropTypes from 'prop-types'
import RankingSortableItem from './RankingSortableItem'
import dayjs from 'dayjs'
import usePollLifecycle from '../../hook/usePollLifecycle'
import usePollControls from '../../hook/usePollControls'
import useCurrentUserId from '../../hook/useCurrentUserId'
import useTableChannel from '../../hook/useTableChannel'
import CollapsibleDescription from '../CollapsibleDescription'
import TimeRemain from './TimeRemain'
import ShareMenu from './ShareMenu'
import PollControlDialogs from './PollControlDialogs'
import CloseVoteIcon from './CloseVoteIcon'

export default function RankingPoll ({ data, id, setMessage }) {
  const { t } = useTranslation()
  const [items, setItems] = useState([])
  const [responses, setResponses] = useState([])
  const [submitted, setSubmitted] = useState(false)
  const [state, setState] = useState(REQUEST_STATE.none)
  const authorId = useCurrentUserId()
  const { closed, setClosed, durationMinutes } = usePollLifecycle(id, data, () => setMessage({ message: t('poll.extendedByAuthor'), severity: 'info' }), authorId)
  const isAuthorResolved = authorId === data.author_id
  const controls = usePollControls(id, { onClose: () => setClosed(true), onExtend: () => {}, setMessage })
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } })
  )

  useEffect(() => {
    getRankingResponses(id).then(({ responses: r, userRanking }) => {
      setResponses(r)
      const opts = data.options ?? []
      if (userRanking.length > 0) {
        setSubmitted(true)
        setItems(userRanking.map(optId => opts.find(o => o.id === optId)).filter(Boolean))
      } else {
        setItems(opts)
      }
    })
  }, [id, data.options])
  useTableChannel('ranking_responses', id, () => getRankingResponses(id).then(({ responses: r }) => setResponses(r)))

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return
    setItems(prev => arrayMove(prev, prev.findIndex(o => o.id === active.id), prev.findIndex(o => o.id === over.id)))
  }

  const handleSubmit = async () => {
    setState(REQUEST_STATE.pending)
    try {
      await setRankingResponse({ pollId: id, orderedOptionIds: items.map(o => o.id) })
      setSubmitted(true)
      track('poll_voted', { pollId: id, pollType: 'ranking' })
      setState(REQUEST_STATE.success)
    } catch (error) {
      setMessage({ message: t(`errors.${error.code}`) || error.message, severity: 'error' })
      setState(REQUEST_STATE.error)
    }
  }

  const opts = data.options ?? []
  const voters = new Set(responses.map(r => r.user_id))
  const scores = computeBordaScores(opts, responses)
  const sortedByScore = [...opts].sort((a, b) => scores[b.id] - scores[a.id])
  const userRanking = submitted ? items.map(o => o.id) : []
  const insights = closed && voters.size > 0 ? computeRankingInsights(opts, responses, userRanking) : null
  const consensusKey = insights ? `poll.rankingConsensus${insights.consensusLevel.charAt(0).toUpperCase() + insights.consensusLevel.slice(1)}` : null
  const optionStats = closed && voters.size > 0 ? computeRankingOptionStats(opts, responses) : null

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
              getExportData={() => exportRankingCSV(data?.title || 'poll', opts, responses)}
            />
          </Stack>
        </Stack>
        <CollapsibleDescription text={data?.description} />
        {!closed
          ? <Stack direction='row' alignItems='center' gap={1} flexWrap='wrap'><TimeRemain createdAtMs={data?.createdAt?.seconds * 1000} durationMinutes={durationMinutes} onExpire={() => setClosed(true)} />{voters.size > 0 && <Chip label={<Typography variant='caption' fontWeight={600}>{t('poll.rankingVoters', { n: voters.size })}</Typography>} size='small' variant='outlined' />}{data.blind && <Tooltip title={t('poll.blindActive')}><LockOutlined sx={{ fontSize: 16, color: 'text.disabled' }} /></Tooltip>}</Stack>
          : <Typography variant='caption' color='text.secondary'>{t('poll.created', { date: dayjs(data.createdAt.seconds * 1000).format('DD/MM/YYYY HH:mm') })}</Typography>}
      </Box>
      <Box px={2.5} py={2} sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        {!closed && !submitted
          ? (
            <>
              <Typography variant='caption' color='text.secondary'>{t('poll.rankingDragHint')}</Typography>
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext items={items.map(o => o.id)} strategy={verticalListSortingStrategy}>
                  {items.map((opt, i) => <RankingSortableItem key={opt.id} id={opt.id} position={i + 1} title={opt.title} submitted={false} />)}
                </SortableContext>
              </DndContext>
            </>
            )
          : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
              {(submitted && !closed ? items : sortedByScore).map((opt, i) => {
                const s = optionStats?.[opt.id]
                return (
                  <Stack
                    key={opt.id} direction='row' alignItems='center' gap={1.5}
                    sx={{ p: 1.5, borderRadius: 1.5, border: '1px solid', borderColor: i < 3 ? RANKING_MEDAL_COLORS[i] : 'divider', borderLeftWidth: i < 3 ? 3 : 1, bgcolor: 'background.paper' }}
                  >
                    <Typography variant='caption' fontWeight={900} sx={{ minWidth: 20, textAlign: 'center', color: i < 3 ? RANKING_MEDAL_COLORS[i] : 'text.disabled' }}>{i + 1}</Typography>
                    <Typography variant='body2' sx={{ flex: 1 }}>{opt.title}</Typography>
                    {s && (
                      <Stack direction='row' gap={1} flexShrink={0}>
                        <Typography variant='caption' color='text.secondary'>{t('poll.rankingFirstChoice', { n: s.firstChoiceCount })}</Typography>
                        <Typography variant='caption' color='text.disabled'>·</Typography>
                        <Typography variant='caption' color='text.secondary'>{t('poll.rankingAvgPos', { n: s.avgPosition })}</Typography>
                      </Stack>
                    )}
                  </Stack>
                )
              })}
            </Box>
            )}
      </Box>
      <Box px={2.5} pb={2} pt={1} sx={{ flexShrink: 0, borderTop: 1, borderColor: 'divider' }}>
        {!closed
          ? submitted
            ? <Stack direction='row' alignItems='center' justifyContent='space-between'><Typography variant='body2' color='text.secondary'>{t('poll.rankingYours')}</Typography><Button size='small' onClick={() => setSubmitted(false)}>{t('poll.rankingUpdate')}</Button></Stack>
            : <Button variant='contained' fullWidth onClick={handleSubmit} disabled={state === REQUEST_STATE.pending || items.length === 0}>{t('poll.rankingSubmit')}</Button>
          : (
            <Stack gap={1}>
              <Stack direction='row' alignItems='center' justifyContent='space-between' flexWrap='wrap' gap={0.5}>
                <Typography variant='body2' color='text.secondary'>{t('poll.closed')}</Typography>
                <Stack direction='row' gap={0.75} flexWrap='wrap'>
                  <Chip label={<Typography variant='caption' fontWeight={600}>{t('poll.rankingVoters', { n: voters.size })}</Typography>} size='small' variant='outlined' />
                  {consensusKey && insights && <Chip label={<Typography variant='caption' fontWeight={600}>{t(consensusKey)}</Typography>} size='small' variant='outlined' color={insights.consensusLevel === 'high' ? 'success' : insights.consensusLevel === 'medium' ? 'warning' : 'default'} />}
                </Stack>
              </Stack>
              {insights?.userMatchCount != null && (
                <Typography variant='caption' color='text.secondary'>
                  {insights.userMatchCount === opts.length
                    ? t('poll.rankingUserMatchAll')
                    : insights.userMatchCount === 0
                      ? t('poll.rankingUserMatchNone')
                      : t('poll.rankingUserMatch', { n: insights.userMatchCount, total: opts.length })}
                </Typography>
              )}
            </Stack>
            )}
      </Box>
      <LinearProgress variant='indeterminate' sx={{ visibility: state === REQUEST_STATE.pending ? 'visible' : 'hidden' }} />
      <PollControlDialogs
        confirmClose={controls.confirmClose} onCancelClose={() => controls.setConfirmClose(false)} onConfirmClose={controls.handleClosePoll}
        confirmExtend={controls.confirmExtend} onCancelExtend={() => controls.setConfirmExtend(false)} onConfirmExtend={controls.handleExtendPoll}
      />
    </Box>
  )
}
RankingPoll.propTypes = { data: PropTypes.object.isRequired, id: PropTypes.string.isRequired, setMessage: PropTypes.func.isRequired }
