import { useEffect } from 'react'
import { supabase } from '../supabase/init'

/**
 * Subscribes to Postgres changes on a table filtered by poll_id.
 * @param {string} table - Table name (e.g. 'word_responses')
 * @param {string} pollId - Poll ID to filter on
 * @param {Function} onUpdate - Callback fired on any change
 */
export default function useTableChannel (table, pollId, onUpdate) {
  useEffect(() => {
    const channelName = `${table}:${pollId}`
    supabase.removeChannel(supabase.channel(channelName))
    const channel = supabase.channel(channelName)
      .on('postgres_changes', { event: '*', schema: 'public', table, filter: `poll_id=eq.${pollId}` }, onUpdate)
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [table, pollId]) // eslint-disable-line react-hooks/exhaustive-deps -- onUpdate is intentionally excluded; it's an inline callback in all callers and table/pollId are stable identifiers that control the subscription lifecycle
}
