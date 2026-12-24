import { useEffect, useRef, useCallback, useState } from 'react'
import { supabase } from '../supabase/init'
import { getQuizPresenterState } from '../supabase/utils'

/**
 * Syncs participant view with presenter state for a quiz session.
 * Handles timed/guided mode advances, finish signal, and per-question countdown.
 *
 * @param {string} sessionId
 * @param {number} questionsLength
 * @param {boolean} alreadyDone - skip subscription if user already completed the quiz
 * @param {{ onAdvance: (newIndex: number) => void, onFinish: () => void }} callbacks
 * @returns {{ presenterTimeLeft: number|null }}
 */
export default function useQuizPresenterSync (sessionId, questionsLength, alreadyDone, { onAdvance, onFinish }) {
  const [presenterTimeLeft, setPresenterTimeLeft] = useState(null)
  const timerRef = useRef(null)

  const startTimer = useCallback((state) => {
    if (state?.mode !== 'timed' || !state.question_started_at || !state.question_duration_seconds) return
    const elapsed = Math.floor((Date.now() - new Date(state.question_started_at).getTime()) / 1000)
    const remaining = Math.max(0, state.question_duration_seconds - elapsed)
    setPresenterTimeLeft(remaining)
    clearInterval(timerRef.current)
    if (remaining > 0) {
      timerRef.current = setInterval(() => {
        setPresenterTimeLeft(prev => {
          if (prev <= 1) { clearInterval(timerRef.current); return 0 }
          return prev - 1
        })
      }, 1000)
    }
  }, [])

  useEffect(() => {
    if (alreadyDone) return

    getQuizPresenterState(sessionId).then(state => {
      if (state?.mode === 'finished') { onFinish(); return }
      if ((state?.mode === 'timed' || state?.mode === 'guided') && state.current_index != null) {
        onAdvance(state.current_index)
      }
      startTimer(state)
    })

    ;['presenter', 'session_close'].forEach(prefix => supabase.removeChannel(supabase.channel(`${prefix}:${sessionId}`)))
    const presenterChannel = supabase.channel(`presenter:${sessionId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'quiz_presenter_state', filter: `session_id=eq.${sessionId}` }, (payload) => {
        const { mode, current_index: newIndex } = payload.new ?? {}
        if (mode === 'finished') { onFinish(); return }
        if (mode === 'timed' || mode === 'guided') {
          onAdvance(newIndex)
          if (newIndex >= questionsLength) onFinish()
          startTimer(payload.new)
        }
      }).subscribe()

    const sessionChannel = supabase.channel(`session_close:${sessionId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'quiz_sessions', filter: `id=eq.${sessionId}` }, (payload) => {
        if (payload.new?.closed_at) onFinish()
      }).subscribe()

    return () => {
      supabase.removeChannel(presenterChannel)
      supabase.removeChannel(sessionChannel)
      clearInterval(timerRef.current)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- sessionId and questionsLength are stable; callbacks are intentionally excluded
  }, [sessionId])

  return { presenterTimeLeft }
}
