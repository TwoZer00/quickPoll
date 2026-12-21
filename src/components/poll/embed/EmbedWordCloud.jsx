import { Box, Button, LinearProgress, Link as MuiLink, Paper, Skeleton, Stack, TextField, Typography } from '@mui/material'
import { OpenInNew } from '@mui/icons-material'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getWordResponses, setWordResponse } from '../../../supabase/utils'
import { REQUEST_STATE } from '../../../const/Const'
import { track } from '../../../utils/analytics'
import usePollClosed from '../../../hook/usePollClosed'
import useTableChannel from '../../../hook/useTableChannel'
import WordCloudView from '../../charts/WordCloudView'
import CollapsibleDescription from '../../CollapsibleDescription'
import TimeRemain from '../TimeRemain'
import GoogleAd from '../../GoogleAd'
import PropTypes from 'prop-types'
import dayjs from 'dayjs'

export default function EmbedWordCloud ({ data, id }) {
  const { t, i18n } = useTranslation()
  const [responses, setResponses] = useState([])
  const [userResponse, setUserResponse] = useState(null)
  const [input, setInput] = useState('')
  const [state, setState] = useState(REQUEST_STATE.none)
  const [duration, setDuration] = useState()
  const [closed, setClosed] = usePollClosed(id, data.closed)
  const [message, setMessage] = useState()
  const pollUrl = `${window.location.origin}/${i18n.language?.slice(0, 2) || 'en'}/poll/${id}`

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
      track('poll_voted', { pollId: id, pollType: 'word_cloud', embed: true })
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
            {data?.description && <CollapsibleDescription text={data.description} />}
            <MuiLink href={pollUrl} target='_blank' rel='noreferrer' underline='none' flexShrink={0}>
              <Button size='small' endIcon={<OpenInNew fontSize='small' />} sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>
                QuickPoll
              </Button>
            </MuiLink>
          </Stack>
          {!closed
            ? <TimeRemain duration={duration} setDuration={setDuration} date={data?.createdAt?.seconds * 1000} durationMinutes={data?.durationMinutes} />
            : <Typography variant='caption' color='text.secondary'>{t('poll.created', { date: dayjs(data.createdAt.seconds * 1000).format('DD/MM/YYYY HH:mm') })}</Typography>}
          <Box sx={{ height: 200 }}>
            {responses.length > 0
              ? <WordCloudView responses={responses} />
              : <Typography variant='body2' color='text.disabled' align='center' sx={{ py: 4 }}>{t('poll.noVotesYet')}</Typography>}
          </Box>
          {!closed
            ? (
              <Box component='form' onSubmit={handleSubmit} display='flex' gap={1}>
                <TextField
                  size='small' fullWidth value={input}
                  onChange={e => setInput(e.target.value)}
                  placeholder={t('poll.wordCloudPlaceholder')}
                  inputProps={{ maxLength: 50 }}
                  disabled={state === REQUEST_STATE.pending}
                />
                <Button type='submit' variant='contained' size='small' disabled={!input.trim() || state === REQUEST_STATE.pending}>
                  {userResponse ? t('poll.wordCloudUpdate') : t('poll.wordCloudSend')}
                </Button>
              </Box>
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
EmbedWordCloud.propTypes = { data: PropTypes.object.isRequired, id: PropTypes.string.isRequired }
