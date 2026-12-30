import { useEffect, useRef, useState } from 'react'
import { supabase } from '../supabase/init'

export default function usePollClosed (id, initialClosed, initialDurationMinutes, onExtended) {
  const [closed, setClosed] = useState(initialClosed)
  const [durationMinutes, setDurationMinutes] = useState(initialDurationMinutes)
  const onExtendedRef = useRef(onExtended)
  useEffect(() => { onExtendedRef.current = onExtended }, [onExtended])

  useEffect(() => {
    if (initialClosed) return
    const channelName = `poll_close:${id}`
    supabase.removeChannel(supabase.channel(channelName))
    const channel = supabase.channel(channelName)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'polls', filter: `id=eq.${id}` }, (payload) => {
        if (payload.new?.closed_at) setClosed(true)
        else if (payload.new?.duration_minutes != null) {
          setDurationMinutes(payload.new.duration_minutes)
          onExtendedRef.current?.()
        }
      })
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [id, initialClosed])

  return { closed, setClosed, durationMinutes }
}
