import { useLoaderData, useParams } from 'react-router-dom'
import PresentMultipleChoice from '../components/poll/present/PresentMultipleChoice'
import PresentWordCloud from '../components/poll/present/PresentWordCloud'
import PresentRating from '../components/poll/present/PresentRating'
import PresentRanking from '../components/poll/present/PresentRanking'

export default function PresentPoll () {
  const data = useLoaderData()
  const { id } = useParams()
  if (data.pollType === 'word_cloud') return <PresentWordCloud data={data} id={id} />
  if (data.pollType === 'rating') return <PresentRating data={data} id={id} />
  if (data.pollType === 'ranking') return <PresentRanking data={data} id={id} />
  return <PresentMultipleChoice data={data} id={id} />
}
