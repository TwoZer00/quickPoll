import { useEffect, useState } from 'react'
import { supabase } from '../supabase/init'

export default function usePollClosed (id, initialClosed) {
  const [closed, setClosed] = useState(initialClosed)

  useEffect(() => {
    if (initialClosed) return
    const channel = supabase.channel(`poll_close:${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'polls', filter: `id=eq.${id}` }, (payload) => {
        if (payload.new?.closed_at) setClosed(true)
      })
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [id, initialClosed])

  return [closed, setClosed]
}
