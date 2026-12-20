import { useLoaderData, useParams } from 'react-router-dom'
import { Box, Button, LinearProgress, Link as MuiLink, Paper, Skeleton, Stack, TextField, Typography } from '@mui/material'
import { useEffect, useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { getResults, setVote, getWordResponses, setWordResponse, requestStateEnum } from '../supabase/utils'
import dayjs from 'dayjs'
import GoogleAd from '../components/GoogleAd'
import useTitle from '../hook/useTitle'
import OptionsList, { useVoteCounts } from '../components/poll/OptionsList'
import TimeRemain from '../components/poll/TimeRemain'
import WordCloudView from '../components/charts/WordCloudView'
import CollapsibleDescription from '../components/CollapsibleDescription'
import { OpenInNew } from '@mui/icons-material'
import { track } from '../utils/analytics'
import { supabase } from '../supabase/init'
import PropTypes from 'prop-types'

function EmbedWordCloud ({ data, id }) {
  const { t } = useTranslation()
  const [responses, setResponses] = useState([])
  const [userResponse, setUserResponse] = useState(null)
  const [input, setInput] = useState('')
  const [state, setState] = useState(requestStateEnum.none)
  const [duration, setDuration] = useState()
  const [closed, setClosed] = useState(data.closed)
  const [message, setMessage] = useState()
  const pollUrl = `${window.location.origin}/${t('lang') || 'en'}/poll/${id}`

  useEffect(() => {
    getWordResponses(id).then(({ responses, userResponse }) => {
      setResponses(responses)
      setUserResponse(userResponse)
      if (userResponse) setInput(userResponse)
    })
  }, [id])

  useEffect(() => {
    const channel = supabase.channel(`word_responses:${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'word_responses', filter: `poll_id=eq.${id}` }, () => {
        getWordResponses(id).then(({ responses }) => setResponses(responses))
      })
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [id])

  useEffect(() => { if (duration !== undefined && duration <= 0) setClosed(true) }, [duration])

  useEffect(() => {
    const channel = supabase.channel(`poll_close:${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'polls', filter: `id=eq.${id}` }, (payload) => {
        if (payload.new?.closed_at) setClosed(true)
      })
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [id])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!input.trim()) return
    setState(requestStateEnum.pending)
    try {
      await setWordResponse({ pollId: id, response: input.trim() })
      setUserResponse(input.trim())
      track('poll_voted', { pollId: id, pollType: 'word_cloud', embed: true })
      setState(requestStateEnum.success)
    } catch (error) {
      setMessage(t(`errors.${error.code}`) || error.message)
      setState(requestStateEnum.error)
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
                  disabled={state === requestStateEnum.pending}
                />
                <Button type='submit' variant='contained' size='small' disabled={!input.trim() || state === requestStateEnum.pending}>
                  {userResponse ? t('poll.changeVote') : t('poll.vote')}
                </Button>
              </Box>
              )
            : <Typography variant='body2' color='text.secondary' align='center'>{t('poll.closed')}</Typography>}
          {message && <Typography variant='caption' color='error'>{message}</Typography>}
        </Box>
        <LinearProgress variant='indeterminate' sx={{ visibility: state === requestStateEnum.pending ? 'visible' : 'hidden' }} />
      </Box>
      <Box className='ad-wrapper'><GoogleAd adSlot='3837806330' /></Box>
    </Stack>
  )
}

EmbedWordCloud.propTypes = {
  data: PropTypes.object.isRequired,
  id: PropTypes.string.isRequired
}

function EmbedMultipleChoice ({ data: initialData, id }) {
  const { t } = useTranslation()
  const [data, setData] = useState(initialData)
  const [state, setState] = useState()
  const [options, setOptions] = useState(initialData.options)
  const [option, setOption] = useState(options.find(o => o.voted)?.id || options[0].id)
  const [results, setResults] = useState()
  const [duration, setDuration] = useState()
  const [message, setMessage] = useState()
  const { voteCounts, applyOptimistic, revertOptimistic } = useVoteCounts(id, options)
  const pollUrl = `${window.location.origin}/${t('lang') || 'en'}/poll/${id}`

  useEffect(() => {
    if (data.closed && options.find(o => o.voted)?.id === option) {
      getResults(id).then(setResults)
    }
  }, [data, id, option, options])

  const handleSubmit = (event) => {
    setState(requestStateEnum.pending)
    event.preventDefault()
    const selectedOption = new FormData(event.currentTarget).get('radio-buttons-group')
    const lastVote = options.find(o => o.voted)
    applyOptimistic(lastVote?.id, selectedOption)
    setVote({ lastVote, voteId: selectedOption, pollId: id })
      .then(() => {
        setOptions(options.map(o => ({ ...o, voted: o.id === selectedOption })))
        setOption(selectedOption)
        track('poll_voted', { pollId: id, embed: true })
        setMessage({ text: t('poll.vote'), severity: 'success' })
        setState(requestStateEnum.success)
      }).catch((error) => {
        revertOptimistic(lastVote?.id, selectedOption)
        setMessage({ text: t(`errors.${error.code}`) || error.message, severity: 'error' })
        setState(requestStateEnum.error)
      })
  }

  useEffect(() => { if (duration <= 0) setData(v => ({ ...v, closed: true })) }, [duration])
  useEffect(() => { if (data?.closed && !isVoted) setOption('-1') }, [data]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const channel = supabase.channel(`poll_close:${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'polls', filter: `id=eq.${id}` }, (payload) => {
        if (payload.new?.closed_at) setData(v => ({ ...v, closed: true }))
      })
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [id])

  const isVoted = useMemo(() => options.some(o => o.voted), [options])
  const isBlind = data.blind && !data.closed

  return (
    <Stack sx={{ p: 1.5, gap: 1.5, minHeight: '100dvh', bgcolor: 'background.default' }}>
      <Box component={Paper} variant='outlined' elevation={0} sx={{ overflow: 'hidden' }}>
        <Box component='form' onSubmit={handleSubmit}>
          <Box component='main' p={2} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <Stack direction='row' alignItems='flex-start' justifyContent='space-between' gap={1}>
              {data?.title
                ? <Typography variant='h6' component='h1' fontWeight={700} sx={{ wordBreak: 'break-word' }}>{data.title}</Typography>
                : <Skeleton variant='text' height={28} width='60%' />}
              <MuiLink href={pollUrl} target='_blank' rel='noreferrer' underline='none' flexShrink={0}>
                <Button size='small' endIcon={<OpenInNew fontSize='small' />} sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>
                  QuickPoll
                </Button>
              </MuiLink>
            </Stack>
            {!data?.closed
              ? <TimeRemain duration={duration} setDuration={setDuration} date={data?.createdAt?.seconds * 1000} durationMinutes={data?.durationMinutes} />
              : <Typography variant='caption' color='text.secondary'>{t('poll.created', { date: dayjs(data.createdAt.seconds * 1000).format('DD/MM/YYYY HH:mm') })}</Typography>}
            <OptionsList poll={{ ...data, id }} options={options} option={option} setOptions={setOptions} handleChange={(e) => setOption(e.target.value)} results={results} id={id} setResults={setResults} voteCounts={isBlind ? {} : voteCounts} />
            {!data?.closed && (
              <Button
                type='submit' variant='contained' size='large'
                sx={{ alignSelf: 'end', px: 4 }}
                disabled={!data || options.find(o => o.voted)?.id === option || state === requestStateEnum.pending}
              >
                {t('poll.vote')}
              </Button>
            )}
            {data?.closed && <Typography variant='body2' color='text.secondary' align='center'>{t('poll.closed')}</Typography>}
            {message && <Typography variant='caption' color={message.severity === 'error' ? 'error' : 'success.main'}>{message.text}</Typography>}
          </Box>
          <LinearProgress variant='indeterminate' sx={{ visibility: state === requestStateEnum.pending ? 'visible' : 'hidden' }} />
        </Box>
      </Box>
      <Box className='ad-wrapper'><GoogleAd adSlot='3837806330' /></Box>
    </Stack>
  )
}

EmbedMultipleChoice.propTypes = {
  data: PropTypes.object.isRequired,
  id: PropTypes.string.isRequired
}

export default function EmbedPoll () {
  const data = useLoaderData()
  const { id } = useParams()
  useTitle({ title: `QuickPoll - ${data?.title}`, description: `Vote on: ${data?.title}` })
  if (data.pollType === 'word_cloud') return <EmbedWordCloud data={data} id={id} />
  return <EmbedMultipleChoice data={data} id={id} />
}
