import { useLoaderData, useOutletContext, useParams, useSearchParams, Link } from 'react-router-dom'
import { Box, Button, Chip, CircularProgress, IconButton, LinearProgress, Paper, Skeleton, Stack, Tooltip, Typography } from '@mui/material'
import { Add, DeleteForever as DeleteForeverIcon, HowToVote, LockOutlined, MoreTime } from '@mui/icons-material'
import { useEffect, useRef, useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { getResults, setVote } from '../supabase/utils'
import { REQUEST_STATE, POLL_VIEW_OPTIONS } from '../const/Const'
import dayjs from 'dayjs'
import GoogleAd from '../components/GoogleAd'
import useTitle from '../hook/useTitle'
import ShareMenu from '../components/poll/ShareMenu'
import OptionsList from '../components/poll/OptionsList'
import useVoteCounts from '../hook/useVoteCounts'
import TimeRemain from '../components/poll/TimeRemain'
import PageWrapper from '../components/PageWrapper'
import { track } from '../utils/analytics'
import { exportCSV } from '../utils/export'
import usePullToRefresh from '../hook/usePullToRefresh'
import CollapsibleDescription from '../components/CollapsibleDescription'
import PropTypes from 'prop-types'
import usePollControls from '../hook/usePollControls'
import useCurrentUserId from '../hook/useCurrentUserId'
import usePollClosed from '../hook/usePollClosed'
import PollControlDialogs from '../components/poll/PollControlDialogs'
import CloseVoteIcon from '../components/poll/CloseVoteIcon'
import WordCloudPoll from '../components/poll/WordCloudPoll'
import RatingPoll from '../components/poll/RatingPoll'
import RankingPoll from '../components/poll/RankingPoll'

function PollPageWrapper ({ children, lang }) {
  const { t } = useTranslation()
  return (
    <Stack flex={1} justifyContent='center' alignItems='center' sx={{ flexDirection: { xs: 'column', lg: 'row' }, gap: 2, p: 2, minHeight: 0 }}>
      <Box sx={{ display: { xs: 'none', lg: 'flex' }, maxWidth: 300, width: '100%' }} className='ad-wrapper'><GoogleAd adSlot='3837806330' /></Box>
      <PageWrapper maxWidth='md' sx={{ p: 0, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        {children}
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <Chip component={Link} to={`/${lang}/create`} label={t('poll.ctaBtn')} size='small' variant='outlined' clickable icon={<Add fontSize='small' />} sx={{ color: 'text.disabled', borderColor: 'divider', fontSize: '0.7rem' }} />
        </Box>
      </PageWrapper>
      <Box sx={{ display: { xs: 'none', lg: 'flex' }, maxWidth: 300, width: '100%' }} className='ad-wrapper'><GoogleAd adSlot='5542566407' /></Box>
    </Stack>
  )
}
PollPageWrapper.propTypes = { children: PropTypes.node.isRequired, lang: PropTypes.string.isRequired }

export default function Poll () {
  const [data, setData] = useState((useLoaderData()))
  const { t } = useTranslation()
  const { setMessage } = useOutletContext()
  const [state, setState] = useState()
  const [options, setOptions] = useState(data.options ?? [])
  const [option, setOption] = useState(options.find(option => option.voted)?.id || options[0]?.id)
  const [results, setResults] = useState()
  const [duration, setDuration] = useState()
  const { id, lang } = useParams()
  const { voteCounts, applyOptimistic, revertOptimistic, refresh } = useVoteCounts(id, options)
  const scrollRef = useRef(null)
  useEffect(() => { scrollRef.current = document.getElementById('main-content') }, [])
  const { refreshing } = usePullToRefresh(refresh, scrollRef)
  useTitle({ title: data?.title || 'Poll', description: t('poll.voteOn', { title: data?.title || '' }) })

  useEffect(() => {
    const getData = async () => { if (options.find(option => option.voted)?.id === option) { const results = await getResults(id); setResults(() => results) } }
    if (data.closed) getData()
  }, [data, id, option, options])

  const handleSubmit = (event) => {
    setState(REQUEST_STATE.pending)
    event.preventDefault()
    const selectedOption = new FormData(event.currentTarget).get('radio-buttons-group')
    const lastVote = options.find(option => option.voted)
    applyOptimistic(lastVote?.id, selectedOption)
    setVote({ voteId: selectedOption, pollId: id })
      .then(() => { setOptions(options.map(o => ({ ...o, voted: o.id === selectedOption }))); setOption(selectedOption); track('poll_voted', { pollId: id }); setState(REQUEST_STATE.success) })
      .catch((error) => { revertOptimistic(lastVote?.id, selectedOption); setMessage({ message: t(`errors.${error.code}`) || error.message, severity: 'error' }); setState(REQUEST_STATE.error) })
  }

  const isVoted = useMemo(() => options.some(o => o.voted), [options])
  const totalVotes = useMemo(() => Object.values(voteCounts).reduce((a, b) => a + b, 0), [voteCounts])

  useEffect(() => {
    if (duration !== undefined && duration <= 0) { setData((value) => ({ ...value, closed: true })); setMessage({ message: t('poll.justClosed'), severity: 'info' }) }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-run when duration hits 0; setData/setMessage/t are stable
  }, [duration])

  useEffect(() => {
    if (data?.closed) { !isVoted && setOption('-1') }
  }, [data, isVoted])

  const isQuiz = data.pollType === 'quiz'
  const votedOption = useMemo(() => options.find(o => o.voted), [options])
  const quizResult = useMemo(() => { if (!isQuiz || !isVoted) return null; return votedOption?.is_correct ? 'correct' : 'wrong' }, [isQuiz, isVoted, votedOption])

  const controls = usePollControls(id, {
    onClose: () => setData(v => ({ ...v, closed: true })),
    onExtend: (mins) => setData(v => ({ ...v, durationMinutes: v.durationMinutes + mins })),
    setMessage
  })
  const authorId = useCurrentUserId()
  const [realtimeClosed] = usePollClosed(id, data.closed)
  useEffect(() => {
    if (realtimeClosed && !data.closed) {
      setData(v => ({ ...v, closed: true }))
      setMessage({ message: t('poll.justClosed'), severity: 'info' })
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only react to realtimeClosed flipping to true
  }, [realtimeClosed])
  const isAuthor = authorId === data.author_id
  const isBlind = data.blind && !data.closed
  const [searchParams] = useSearchParams()
  const paramView = searchParams.get('resultsOnly')?.toLowerCase()
  const [viewMode, setViewMode] = useState(POLL_VIEW_OPTIONS.includes(paramView) ? paramView : data.closed ? 'bars' : 'vote')
  const [peekResults, setPeekResults] = useState(!isBlind && POLL_VIEW_OPTIONS.includes(paramView) && paramView !== 'vote')

  if (data.pollType === 'word_cloud') return <><Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}><PollPageWrapper lang={lang}><WordCloudPoll data={data} id={id} setMessage={setMessage} /></PollPageWrapper></Box></>
  if (data.pollType === 'rating') return <><Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}><PollPageWrapper lang={lang}><RatingPoll data={data} id={id} setMessage={setMessage} /></PollPageWrapper></Box></>
  if (data.pollType === 'ranking') return <><Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}><PollPageWrapper lang={lang}><RankingPoll data={data} id={id} setMessage={setMessage} /></PollPageWrapper></Box></>

  return (
    <>
      <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
        {refreshing && <Box sx={{ display: 'flex', justifyContent: 'center', py: 1 }}><CircularProgress size={20} /></Box>}
        <Stack flex={1} justifyContent='center' alignItems='center' sx={{ flexDirection: { xs: 'column', lg: 'row' }, gap: 2, p: 2, minHeight: 0 }}>
          <Box sx={{ display: { xs: 'none', lg: 'flex' }, maxWidth: 300, width: '100%' }} className='ad-wrapper'><GoogleAd adSlot='3837806330' /></Box>
          <PageWrapper maxWidth='md' sx={{ p: 0, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            <Box component='form' onSubmit={handleSubmit} width='100%' sx={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
              <Box component={Paper} width='100%' variant='outlined' elevation={0} sx={{ display: 'flex', flexDirection: 'column', maxHeight: 'calc(100dvh - 120px)', overflow: 'hidden' }}>
                <Box component='main' p={2.5} pb={1} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, flexShrink: 0 }}>
                  <Stack direction='row' alignItems='flex-start' justifyContent='space-between' gap={1}>
                    {data?.title ? <Typography variant='h4' component='h1' fontWeight={700} title={data?.title} sx={{ overflow: 'hidden', textOverflow: 'ellipsis', wordBreak: 'break-word', flex: 1 }}>{data?.title}</Typography> : <Skeleton variant='text' height={32} width='12ch' />}
                    <Stack direction='row' alignItems='center' gap={0.5}>
                      {isAuthor && !data?.closed && (
                        <>
                          <Tooltip title={t('poll.extendPoll')}><IconButton sx={{ minWidth: 48, minHeight: 48 }} onClick={() => controls.setConfirmExtend(true)}><MoreTime /></IconButton></Tooltip>
                          <Tooltip title={t('poll.closePoll')}><IconButton sx={{ minWidth: 48, minHeight: 48 }} onClick={() => controls.setConfirmClose(true)}><CloseVoteIcon /></IconButton></Tooltip>
                        </>
                      )}
                      <ShareMenu
                        setMessage={setMessage} poll={data}
                        hasData={Object.keys(voteCounts).length === options.length && Object.values(voteCounts).reduce((a, b) => a + b, 0) > 0}
                        getExportData={() => exportCSV(data?.title || 'poll', options, voteCounts)}
                      />
                    </Stack>
                  </Stack>
                  <CollapsibleDescription text={data?.description} />
                  {!data?.closed
                    ? (
                      <Stack direction='row' alignItems='center' gap={1} flexWrap='wrap'>
                        <TimeRemain setDuration={setDuration} date={data && data?.createdAt?.seconds * 1000} durationMinutes={data?.durationMinutes} />
                        {totalVotes > 0 && !isVoted && !peekResults && !isBlind && <Chip icon={<HowToVote fontSize='small' />} label={<Typography variant='caption' fontWeight={600}>{totalVotes}</Typography>} size='small' variant='outlined' />}
                        {isBlind && <Tooltip title={t('poll.blindActive')}><LockOutlined sx={{ fontSize: 16, color: 'text.disabled' }} /></Tooltip>}
                        {isAuthor && data.deleteDelayMinutes !== null && <Tooltip title={data.deleteDelayMinutes === 0 ? t('poll.deletingSoon') : t('poll.deletingAt', { time: dayjs(data.createdAt.seconds * 1000 + (data.durationMinutes + data.deleteDelayMinutes) * 60000).format('HH:mm') })}><DeleteForeverIcon sx={{ fontSize: 16, color: 'text.disabled' }} /></Tooltip>}
                      </Stack>
                      )
                    : (
                      <Stack direction='row' alignItems='center' gap={1} flexWrap='wrap'>
                        <Typography variant='caption' color='text.secondary'>{t('poll.created', { date: dayjs(data.createdAt.seconds * 1000).format('DD/MM/YYYY HH:mm') })}</Typography>
                        {data.deleteDelayMinutes !== null && <Chip icon={<DeleteForeverIcon fontSize='small' />} label={data.deleteDelayMinutes === 0 ? t('poll.deletingSoon') : t('poll.deletingAt', { time: dayjs(data.createdAt.seconds * 1000 + (data.durationMinutes + data.deleteDelayMinutes) * 60000).format('HH:mm') })} size='small' color='error' variant='outlined' />}
                      </Stack>
                      )}
                </Box>
                <OptionsList poll={{ ...data, id }} options={options} option={option} setOptions={setOptions} handleChange={(event) => setOption(event.target.value)} results={results} id={id} setResults={setResults} voteCounts={isBlind ? {} : voteCounts} onViewChange={(v) => { setViewMode(v); setPeekResults(v !== 'vote') }} forceShowResult={peekResults} isVoted={isVoted} />
                <Box px={2.5} pb={2} pt={1} sx={{ flexShrink: 0, borderTop: 1, borderColor: 'divider', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  {isQuiz && isVoted && quizResult && (
                    <Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                      <Typography variant='body2' fontWeight={700} color={quizResult === 'correct' ? 'success.main' : 'error.main'}>{quizResult === 'correct' ? t('poll.quizCorrect') : t('poll.quizWrong')}</Typography>
                      {quizResult === 'wrong' && <Typography variant='caption' color='text.secondary'>{t('poll.quizCorrectWas', { option: options.find(o => o.is_correct)?.title })}</Typography>}
                      {(data?.closed || quizResult) && totalVotes > 0 && <Typography variant='caption' color='text.secondary'>{t('poll.quizScore', { correct: voteCounts[options.find(o => o.is_correct)?.id] ?? 0, total: totalVotes })}</Typography>}
                    </Box>
                  )}
                  {!data?.closed && viewMode === 'vote' && !isQuiz && (
                    <>
                      {!isVoted && Object.values(voteCounts).some(v => v > 0) && !isBlind && <Button size='small' color='inherit' sx={{ color: 'text.secondary' }} onClick={() => { setPeekResults(true); setViewMode('bars') }}>{t('poll.seeResults')}</Button>}
                      <Box sx={{ ml: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0.5 }}>
                        {isVoted && options.find(o => o.voted)?.id === option && <Typography variant='caption' color='text.secondary'>{t('poll.changeVoteHint')}</Typography>}
                        <Button type='submit' variant='contained' color='primary' size='large' sx={{ px: 4, ...(!isVoted && { animation: 'pulse 2s ease-in-out infinite', '@keyframes pulse': { '0%,100%': { boxShadow: '0 0 0 0 rgba(57,73,171,0.5)' }, '50%': { boxShadow: '0 0 0 8px rgba(57,73,171,0)' } } }) }} disabled={!data || (options.find(option => option.voted)?.id === option || state === REQUEST_STATE.pending)}>
                          {isVoted && options.find(o => o.voted)?.id !== option ? t('poll.changeVote') : t('poll.vote')}
                        </Button>
                      </Box>
                    </>
                  )}
                  {!data?.closed && viewMode === 'vote' && isQuiz && !isVoted && (
                    <Box sx={{ ml: 'auto' }}>
                      <Button type='submit' variant='contained' color='primary' size='large' sx={{ px: 4, animation: 'pulse 2s ease-in-out infinite', '@keyframes pulse': { '0%,100%': { boxShadow: '0 0 0 0 rgba(57,73,171,0.5)' }, '50%': { boxShadow: '0 0 0 8px rgba(57,73,171,0)' } } }} disabled={!data || state === REQUEST_STATE.pending}>{t('poll.vote')}</Button>
                    </Box>
                  )}
                  {!data?.closed && viewMode !== 'vote' && !isVoted && <Button size='small' color='inherit' sx={{ color: 'text.secondary' }} onClick={() => { setPeekResults(false); setViewMode('vote') }}>{t('poll.backToVote')}</Button>}
                  {data?.closed && <Typography variant='body2' color='text.secondary' align='center' sx={{ width: '100%' }}>{t('poll.closed')}</Typography>}
                </Box>
                <LinearProgress variant='indeterminate' sx={{ visibility: state === REQUEST_STATE.pending ? 'visible' : 'hidden' }} />
              </Box>
            </Box>
            {(isVoted || data?.closed) && (
              <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                <Chip component={Link} to={`/${lang}/create`} label={t('poll.ctaBtn')} size='small' variant='outlined' clickable icon={<Add fontSize='small' />} sx={{ color: 'text.disabled', borderColor: 'divider', fontSize: '0.7rem' }} />
              </Box>
            )}
          </PageWrapper>
          <Box sx={{ display: { xs: 'none', lg: 'flex' }, maxWidth: 300, width: '100%' }} className='ad-wrapper'><GoogleAd adSlot='5542566407' /></Box>
        </Stack>
      </Box>
      <PollControlDialogs
        confirmClose={controls.confirmClose} onCancelClose={() => controls.setConfirmClose(false)} onConfirmClose={controls.handleClosePoll}
        confirmExtend={controls.confirmExtend} onCancelExtend={() => controls.setConfirmExtend(false)} onConfirmExtend={controls.handleExtendPoll}
      />
    </>
  )
}
