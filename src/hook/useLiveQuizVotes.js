import { useEffect, useState } from 'react'
import { supabase } from '../supabase/init'
import { getVotesByPollIds } from '../supabase/utils'

/**
 * Subscribes to live votes across all polls in a quiz session.
 * Returns a userVotes map: { [userId]: { [pollId]: optionId } }
 *
 * @param {string[]} pollIds
 * @param {object} initialVotes - initial userVotes from loader
 */
export default function useLiveQuizVotes (pollIds, initialVotes = {}) {
  const [liveUserVotes, setLiveUserVotes] = useState(initialVotes)

  useEffect(() => {
    if (!pollIds.length) return
    const refresh = async () => {
      const map = await getVotesByPollIds(pollIds)
      setLiveUserVotes(map)
    }
    const channels = pollIds.map(pollId => {
      const channelName = `present_votes:${pollId}`
      supabase.removeChannel(supabase.channel(channelName))
      return supabase.channel(channelName)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'votes', filter: `poll_id=eq.${pollId}` }, refresh)
        .subscribe()
    })
    return () => channels.forEach(c => supabase.removeChannel(c))
  }, [pollIds.join(',')]) // eslint-disable-line react-hooks/exhaustive-deps -- pollIds array identity is unstable; join is stable

  return liveUserVotes
}
