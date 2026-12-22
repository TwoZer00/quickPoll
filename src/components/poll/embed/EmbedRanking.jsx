import { Box, Button, LinearProgress, Link as MuiLink, Paper, Skeleton, Stack, Typography } from '@mui/material'
import { OpenInNew } from '@mui/icons-material'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getRankingResponses, setRankingResponse } from '../../../supabase/utils'
import { REQUEST_STATE } from '../../../const/Const'
import { track } from '../../../utils/analytics'
import { DndContext, closestCenter, PointerSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import usePollClosed from '../../../hook/usePollClosed'
import useTableChannel from '../../../hook/useTableChannel'
import TimeRemain from '../TimeRemain'
import GoogleAd from '../../GoogleAd'
import PropTypes from 'prop-types'
import dayjs from 'dayjs'

function EmbedSortableItem ({ id, position, title }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id })
  return (
    <Box
      ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : 'auto' }}
      sx={{ display: 'flex', alignItems: 'center', gap: 1, p: 1, borderRadius: 1.5, border: '1px solid', borderColor: isDragging ? 'primary.main' : 'divider', bgcolor: isDragging ? 'action.selected' : 'background.paper', cursor: 'grab', userSelect: 'none' }}
      {...attributes} {...listeners}
    >
      <Typography variant='caption' fontWeight={700} sx={{ minWidth: 18, color: 'primary.main' }}>{position}</Typography>
      <Typography variant='body2' sx={{ flex: 1 }}>{title}</Typography>
      <Box sx={{ color: 'text.disabled' }}>⠿</Box>
    </Box>
  )
}
EmbedSortableItem.propTypes = { id: PropTypes.string.isRequired, position: PropTypes.number.isRequired, title: PropTypes.string.isRequired }

export default function EmbedRanking ({ data, id }) {
  const { t, i18n } = useTranslation()
  const [items, setItems] = useState([])
  const [submitted, setSubmitted] = useState(false)
  const [state, setState] = useState(REQUEST_STATE.none)
  const [duration, setDuration] = useState()
  const [closed, setClosed] = usePollClosed(id, data.closed)
  const [message, setMessage] = useState()
  const pollUrl = `${window.location.origin}/${i18n.language?.slice(0, 2) || 'en'}/poll/${id}`

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } })
  )

  useEffect(() => {
    getRankingResponses(id).then(({ userRanking }) => {
      if (userRanking.length > 0) {
        setSubmitted(true)
        setItems(userRanking.map(optId => data.options.find(o => o.id === optId)).filter(Boolean))
      } else {
        setItems(data.options ?? [])
      }
    })
  }, [id, data.options])
  useTableChannel('ranking_responses', id, () => getRankingResponses(id).then(({ userRanking }) => {
    if (userRanking.length > 0) setItems(userRanking.map(optId => data.options.find(o => o.id === optId)).filter(Boolean))
  }).catch(() => {}))

  useEffect(() => { if (duration !== undefined && duration <= 0) setClosed(true) }, [duration]) // eslint-disable-line react-hooks/exhaustive-deps -- setClosed is stable; only react to duration hitting 0

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return
    setItems(prev => arrayMove(prev, prev.findIndex(o => o.id === active.id), prev.findIndex(o => o.id === over.id)))
  }

  const handleSubmit = async () => {
    setState(REQUEST_STATE.pending)
    try {
      await setRankingResponse({ pollId: id, orderedOptionIds: items.map(o => o.id) })
      setSubmitted(true)
      track('poll_voted', { pollId: id, pollType: 'ranking', embed: true })
      setState(REQUEST_STATE.success)
    } catch (error) {
      setMessage(t(`errors.${error.code}`) || error.message)
      setState(REQUEST_STATE.error)
    }
  }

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
            ? <TimeRemain setDuration={setDuration} date={data?.createdAt?.seconds * 1000} durationMinutes={data?.durationMinutes} />
            : <Typography variant='caption' color='text.secondary'>{t('poll.created', { date: dayjs(data.createdAt.seconds * 1000).format('DD/MM/YYYY HH:mm') })}</Typography>}
          {!closed && !submitted
            ? (
              <>
                <Typography variant='caption' color='text.secondary'>{t('poll.rankingDragHint')}</Typography>
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                  <SortableContext items={items.map(o => o.id)} strategy={verticalListSortingStrategy}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
                      {items.map((opt, i) => <EmbedSortableItem key={opt.id} id={opt.id} position={i + 1} title={opt.title} />)}
                    </Box>
                  </SortableContext>
                </DndContext>
                <Button variant='contained' onClick={handleSubmit} disabled={state === REQUEST_STATE.pending}>{t('poll.rankingSubmit')}</Button>
              </>
              )
            : (
              <>
                {items.map((opt, i) => (
                  <Stack key={opt.id} direction='row' alignItems='center' gap={1} sx={{ p: 1, borderRadius: 1.5, border: '1px solid', borderColor: 'divider' }}>
                    <Typography variant='caption' fontWeight={700} color='primary.main'>{i + 1}</Typography>
                    <Typography variant='body2'>{opt.title}</Typography>
                  </Stack>
                ))}
                {!closed && <Button size='small' onClick={() => setSubmitted(false)}>{t('poll.rankingUpdate')}</Button>}
              </>
              )}
          {closed && <Typography variant='body2' color='text.secondary' align='center'>{t('poll.closed')}</Typography>}
          {message && <Typography variant='caption' color='error'>{message}</Typography>}
        </Box>
        <LinearProgress variant='indeterminate' sx={{ visibility: state === REQUEST_STATE.pending ? 'visible' : 'hidden' }} />
      </Box>
      <Box className='ad-wrapper'><GoogleAd adSlot='3837806330' /></Box>
    </Stack>
  )
}
EmbedRanking.propTypes = { data: PropTypes.object.isRequired, id: PropTypes.string.isRequired }
