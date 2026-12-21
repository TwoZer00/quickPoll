import { useEffect, useRef, useState } from 'react'
import { supabase } from '../supabase/init'

export default function useInitAuth () {
  const isFirstLoad = !localStorage.getItem('app_loaded')
  const [authReady, setAuthReady] = useState(!isFirstLoad)
  const authDoneRef = useRef(false)
  const animDoneRef = useRef(false)

  const tryReady = () => {
    if (authDoneRef.current && animDoneRef.current) {
      localStorage.setItem('app_loaded', '1')
      setAuthReady(true)
    }
  }

  useEffect(() => {
    if (!isFirstLoad) return
    supabase.auth.getSession().then(() => {
      authDoneRef.current = true
      tryReady()
    })
    const fallback = setTimeout(() => {
      localStorage.setItem('app_loaded', '1')
      setAuthReady(true)
    }, 4000)
    return () => clearTimeout(fallback)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- isFirstLoad is derived from localStorage at mount, intentionally run once

  const onAnimationEnd = () => {
    animDoneRef.current = true
    tryReady()
  }

  return { authReady, onAnimationEnd }
}
