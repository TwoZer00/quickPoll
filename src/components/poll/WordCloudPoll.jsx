import { Box, Button, IconButton, LinearProgress, Paper, Skeleton, Stack, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material'
import { CloudOutlined, FormatListBulleted, LockOutlined, MoreTime } from '@mui/icons-material'
import { useEffect, useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useTheme } from '@mui/material/styles'
import { getWordResponses, setWordResponse } from '../../supabase/utils'
import { REQUEST_STATE } from '../../const/Const'
import { track } from '../../utils/analytics'
import { exportWordCloudCSV } from '../../utils/export'
import PropTypes from 'prop-types'
import dayjs from 'dayjs'
import usePollClosed from '../../hook/usePollClosed'
import usePollControls from '../../hook/usePollControls'
import useCurrentUserId from '../../hook/useCurrentUserId'
import useTableChannel from '../../hook/useTableChannel'
import WordCloudView from '../charts/WordCloudView'
import CollapsibleDescription from '../CollapsibleDescription'
import TimeRemain from './TimeRemain'
import ShareMenu from './ShareMenu'
import PollControlDialogs from './PollControlDialogs'
import CloseVoteIcon from './CloseVoteIcon'

function WordListView ({ responses }) {
  const theme = useTheme()
  const words = useMemo(() => {
    const map = {}
    responses.forEach(({ response }) => {
      const w = response.trim().toLowerCase()
      if (w) map[w] = (map[w] || 0) + 1
    })
    return Object.entries(map).map(([text, count]) => ({ text, count })).sort((a, b) => b.count - a.count)
  }, [responses])
  const max = words.length ? words[0].count : 1
  return (
    <Box sx={{ height: '100%', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 0.5 }}>
      {words.map(({ text, count }) => (
        <Stack key={text} direction='row' alignItems='center' gap={1}>
          <Typography variant='body2' sx={{ minWidth: 100, maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{text}</Typography>
          <Box sx={{ flex: 1, height: 6, borderRadius: 1, bgcolor: 'action.hover' }}>
            <Box sx={{ width: `${(count / max) * 100}%`, height: '100%', borderRadius: 1, bgcolor: theme.palette.primary.main, transition: 'width 0.4s ease' }} />
          </Box>
          <Typography variant='caption' color='text.secondary' sx={{ minWidth: 24, textAlign: 'right' }}>{count}</Typography>
        </Stack>
      ))}
    </Box>
  )
}
WordListView.propTypes = { responses: PropTypes.array.isRequired }

export default function WordCloudPoll ({ data, id, setMessage }) {
  const { t } = useTranslation()
  const [responses, setResponses] = useState([])
  const [userResponse, setUserResponse] = useState(null)
  const [input, setInput] = useState('')
  const [state, setState] = useState(REQUEST_STATE.none)
  const [duration, setDuration] = useState()
  const [durationMinutes, setDurationMinutes] = useState(data.durationMinutes)
  const [closed, setClosed] = usePollClosed(id, data.closed)
  const [view, setView] = useState('cloud')
  const authorId = useCurrentUserId()
  const isAuthorResolved = authorId === data.author_id
  const controls = usePollControls(id, { onClose: () => setClosed(true), onExtend: (mins) => setDurationMinutes(v => v + mins), setMessage })

  useEffect(() => {
    getWordResponses(id).then(({ responses: r, userResponse: ur }) => {
      setResponses(r)
      setUserResponse(ur)
      if (ur) setInput(ur)
    })
  }, [id])
  useTableChannel('word_responses', id, () => getWordResponses(id).then(({ responses: r }) => setResponses(r)))
  useEffect(() => { if (duration !== undefined && duration <= 0) setClosed(true) }, [duration]) // eslint-disable-line react-hooks/exhaustive-deps -- setClosed is stable; only react to duration hitting 0

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!input.trim()) return
    setState(REQUEST_STATE.pending)
    try {
      await setWordResponse({ pollId: id, response: input.trim() })
      setUserResponse(input.trim())
      track('poll_voted', { pollId: id, pollType: 'word_cloud' })
      setState(REQUEST_STATE.success)
    } catch (error) {
      setMessage({ message: t(`errors.${error.code}`) || error.message, severity: 'error' })
      setState(REQUEST_STATE.error)
    }
  }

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
              getExportData={() => exportWordCloudCSV(data?.title || 'poll', responses)}
            />
          </Stack>
        </Stack>
        <CollapsibleDescription text={data?.description} />
        {!closed && (
          <Stack direction='row' alignItems='center' justifyContent='space-between' gap={1}>
            <Stack direction='row' alignItems='center' gap={1} flexWrap='wrap'>
              <TimeRemain setDuration={setDuration} date={data?.createdAt?.seconds * 1000} durationMinutes={durationMinutes} />
              {data.blind && <Tooltip title={t('poll.blindActive')}><LockOutlined sx={{ fontSize: 16, color: 'text.disabled' }} /></Tooltip>}
            </Stack>
            <ToggleButtonGroup size='small' value={view} exclusive onChange={(_, v) => v && setView(v)}>
              <ToggleButton value='cloud'><CloudOutlined fontSize='small' /></ToggleButton>
              <ToggleButton value='list'><FormatListBulleted fontSize='small' /></ToggleButton>
            </ToggleButtonGroup>
          </Stack>
        )}
        {closed && <Typography variant='caption' color='text.secondary'>{t('poll.created', { date: dayjs(data.createdAt.seconds * 1000).format('DD/MM/YYYY HH:mm') })}</Typography>}
      </Box>
      <Box px={2.5} py={2} sx={{ maxHeight: 'calc(100dvh - 320px)', overflow: 'hidden' }}>
        {responses.length > 0 ? view === 'cloud' ? <WordCloudView responses={responses} /> : <WordListView responses={responses} /> : <Typography variant='body2' color='text.disabled' align='center' sx={{ py: 4 }}>{t('poll.noVotesYet')}</Typography>}
      </Box>
      <Box px={2.5} pb={2} pt={1} sx={{ flexShrink: 0, borderTop: 1, borderColor: 'divider' }}>
        {!closed
          ? (
            <Box component='form' onSubmit={handleSubmit} display='flex' gap={1}>
              <TextField size='small' fullWidth value={input} onChange={e => setInput(e.target.value)} placeholder={t('poll.wordCloudPlaceholder')} inputProps={{ maxLength: 50 }} disabled={state === REQUEST_STATE.pending} />
              <Button type='submit' variant='contained' size='small' disabled={!input.trim() || state === REQUEST_STATE.pending}>{userResponse ? t('poll.wordCloudUpdate') : t('poll.wordCloudSend')}</Button>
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
WordCloudPoll.propTypes = { data: PropTypes.object.isRequired, id: PropTypes.string.isRequired, setMessage: PropTypes.func.isRequired }
