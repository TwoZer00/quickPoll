import { useEffect, useState } from 'react'
import { supabase } from '../supabase/init'

const TIMEOUT_MS = 4000

export default function useIsolatedAuth () {
  const [authReady, setAuthReady] = useState(false)

  useEffect(() => {
    const ready = () => setAuthReady(true)
    const fallback = setTimeout(ready, TIMEOUT_MS)

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        supabase.auth.signInAnonymously().then(ready).catch(ready)
      } else {
        ready()
      }
    }).catch(ready).finally(() => clearTimeout(fallback))

    return () => clearTimeout(fallback)
  }, [])

  return { authReady }
}
