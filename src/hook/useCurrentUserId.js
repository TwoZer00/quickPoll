import { useEffect, useState } from 'react'
import { supabase } from '../supabase/init'

export default function useCurrentUserId () {
  const [userId, setUserId] = useState(null)
  useEffect(() => {
    supabase.auth.getUser().then(({ data: u }) => setUserId(u?.user?.id ?? null)).catch(() => {})
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user?.id ?? null)
    })
    return () => subscription.unsubscribe()
  }, [])
  return userId
}
