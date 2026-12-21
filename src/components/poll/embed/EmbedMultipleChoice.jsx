import { Box, Button, LinearProgress, Link as MuiLink, Paper, Skeleton, Stack, Typography } from '@mui/material'
import { OpenInNew } from '@mui/icons-material'
import { useEffect, useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { getResults, setVote } from '../../../supabase/utils'
import { REQUEST_STATE } from '../../../const/Const'
import { track } from '../../../utils/analytics'
import useVoteCounts from '../../../hook/useVoteCounts'
import usePollClosed from '../../../hook/usePollClosed'
import OptionsList from '../OptionsList'
import TimeRemain from '../TimeRemain'
import GoogleAd from '../../GoogleAd'
import PropTypes from 'prop-types'
import dayjs from 'dayjs'

export default function EmbedMultipleChoice ({ data: initialData, id, isQuiz = false }) {
  const { t, i18n } = useTranslation()
  const [data, setData] = useState(initialData)
  const [state, setState] = useState()
  const [options, setOptions] = useState(initialData.options)
  const [option, setOption] = useState(options.find(o => o.voted)?.id || options[0]?.id)
  const [results, setResults] = useState()
  const [duration, setDuration] = useState()
  const [message, setMessage] = useState()
  const { voteCounts, applyOptimistic, revertOptimistic } = useVoteCounts(id, options)
  const pollUrl = `${window.location.origin}/${i18n.language?.slice(0, 2) || 'en'}/poll/${id}`
  const isVoted = useMemo(() => options.some(o => o.voted), [options])
  const votedOption = useMemo(() => options.find(o => o.voted), [options])
  const quizResult = useMemo(() => {
    if (!isQuiz || !isVoted) return null
    return votedOption?.is_correct ? 'correct' : 'wrong'
  }, [isQuiz, isVoted, votedOption])

  useEffect(() => {
    if (data.closed && options.find(o => o.voted)?.id === option) {
      getResults(id).then(setResults)
    }
  }, [data, id, option, options])

  const handleSubmit = (event) => {
    setState(REQUEST_STATE.pending)
    event.preventDefault()
    const selectedOption = new FormData(event.currentTarget).get('radio-buttons-group')
    const lastVote = options.find(o => o.voted)
    applyOptimistic(lastVote?.id, selectedOption)
    setVote({ voteId: selectedOption, pollId: id })
      .then(() => {
        setOptions(options.map(o => ({ ...o, voted: o.id === selectedOption })))
        setOption(selectedOption)
        track('poll_voted', { pollId: id, embed: true })
        setMessage({ text: t('poll.vote'), severity: 'success' })
        setState(REQUEST_STATE.success)
      }).catch((error) => {
        revertOptimistic(lastVote?.id, selectedOption)
        setMessage({ text: t(`errors.${error.code}`) || error.message, severity: 'error' })
        setState(REQUEST_STATE.error)
      })
  }

  useEffect(() => { if (duration !== undefined && duration <= 0) setData(v => ({ ...v, closed: true })) }, [duration]) // eslint-disable-line react-hooks/exhaustive-deps -- setData is stable; only react to duration hitting 0
  useEffect(() => { if (data?.closed && !isVoted) setOption('-1') }, [data]) // eslint-disable-line react-hooks/exhaustive-deps -- isVoted intentionally excluded; only sync option when poll closes

  const [pollClosed] = usePollClosed(id, data.closed)
  useEffect(() => { if (pollClosed) setData(v => ({ ...v, closed: true })) }, [pollClosed])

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
                <Button size='small' endIcon={<OpenInNew fontSize='small' />} sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}>QuickPoll</Button>
              </MuiLink>
            </Stack>
            {!data?.closed
              ? <TimeRemain duration={duration} setDuration={setDuration} date={data?.createdAt?.seconds * 1000} durationMinutes={data?.durationMinutes} />
              : <Typography variant='caption' color='text.secondary'>{t('poll.created', { date: dayjs(data.createdAt.seconds * 1000).format('DD/MM/YYYY HH:mm') })}</Typography>}
            <OptionsList poll={{ ...data, id }} options={options} option={option} setOptions={setOptions} handleChange={(e) => setOption(e.target.value)} results={results} id={id} setResults={setResults} voteCounts={isBlind ? {} : voteCounts} />
            {isQuiz && isVoted && quizResult && (
              <Box>
                <Typography variant='body2' fontWeight={700} color={quizResult === 'correct' ? 'success.main' : 'error.main'}>
                  {quizResult === 'correct' ? t('poll.quizCorrect') : t('poll.quizWrong')}
                </Typography>
                {quizResult === 'wrong' && (
                  <Typography variant='caption' color='text.secondary'>
                    {t('poll.quizCorrectWas', { option: options.find(o => o.is_correct)?.title })}
                  </Typography>
                )}
              </Box>
            )}
            {!data?.closed && !isQuiz && (
              <Button
                type='submit' variant='contained' size='large' sx={{ alignSelf: 'end', px: 4 }}
                disabled={!data || options.find(o => o.voted)?.id === option || state === REQUEST_STATE.pending}
              >
                {t('poll.vote')}
              </Button>
            )}
            {!data?.closed && isQuiz && !isVoted && (
              <Button
                type='submit' variant='contained' size='large' sx={{ alignSelf: 'end', px: 4 }}
                disabled={!data || state === REQUEST_STATE.pending}
              >
                {t('poll.vote')}
              </Button>
            )}
            {data?.closed && <Typography variant='body2' color='text.secondary' align='center'>{t('poll.closed')}</Typography>}
            {message && <Typography variant='caption' color={message.severity === 'error' ? 'error' : 'success.main'}>{message.text}</Typography>}
          </Box>
          <LinearProgress variant='indeterminate' sx={{ visibility: state === REQUEST_STATE.pending ? 'visible' : 'hidden' }} />
        </Box>
      </Box>
      <Box className='ad-wrapper'><GoogleAd adSlot='3837806330' /></Box>
    </Stack>
  )
}
EmbedMultipleChoice.propTypes = { data: PropTypes.object.isRequired, id: PropTypes.string.isRequired, isQuiz: PropTypes.bool }
