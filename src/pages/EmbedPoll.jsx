import { useLoaderData, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import useTitle from '../hook/useTitle'
import EmbedWordCloud from '../components/poll/embed/EmbedWordCloud'
import EmbedMultipleChoice from '../components/poll/embed/EmbedMultipleChoice'
import EmbedRating from '../components/poll/embed/EmbedRating'
import EmbedRanking from '../components/poll/embed/EmbedRanking'

export default function EmbedPoll () {
  const data = useLoaderData()
  const { id } = useParams()
  const { t } = useTranslation()
  useTitle({ title: `QuickPoll - ${data?.title}`, description: t('poll.voteOn', { title: data?.title || '' }) })
  if (data.pollType === 'word_cloud') return <EmbedWordCloud data={data} id={id} />
  if (data.pollType === 'rating') return <EmbedRating data={data} id={id} />
  if (data.pollType === 'ranking') return <EmbedRanking data={data} id={id} />
  if (data.pollType === 'quiz') return <EmbedMultipleChoice data={data} id={id} isQuiz />
  return <EmbedMultipleChoice data={data} id={id} />
}
