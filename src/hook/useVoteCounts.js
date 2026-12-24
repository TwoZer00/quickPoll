import { useEffect, useRef, useState } from 'react'
import { supabase } from '../supabase/init'

const DEBOUNCE_MS = 300

export default function useVoteCounts (pollId, options) {
  const [voteCounts, setVoteCounts] = useState({})
  const bufferRef = useRef({})
  const timerRef = useRef(null)
  const optionsRef = useRef(options)
  const localDeltaRef = useRef({})

  useEffect(() => { optionsRef.current = options }, [options])

  useEffect(() => {
    if (!pollId || !options.length) return
    supabase.from('votes').select('option_id').eq('poll_id', pollId).then(({ data }) => {
      if (!data) return
      const counts = {}
      optionsRef.current.forEach(o => { counts[o.id] = 0 })
      data.forEach(v => { if (counts[v.option_id] !== undefined) counts[v.option_id]++ })
      setVoteCounts(counts)
      bufferRef.current = counts
    }).catch(() => {})
  }, [pollId]) // eslint-disable-line react-hooks/exhaustive-deps -- options intentionally excluded, tracked via optionsRef

  useEffect(() => {
    if (!pollId) return

    const flush = () => {
      const pending = { ...bufferRef.current }
      setVoteCounts(prev => {
        const hasChanges = Object.keys(pending).some(k => prev[k] !== pending[k])
        return hasChanges ? { ...prev, ...pending } : prev
      })
    }

    const channelName = `votes:${pollId}`
    supabase.removeChannel(supabase.channel(channelName))
    const channel = supabase.channel(channelName)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'votes', filter: `poll_id=eq.${pollId}` }, (payload) => {
        const newOptId = payload.new?.option_id
        const oldOptId = payload.old?.option_id

        if (payload.eventType === 'UPDATE' && localDeltaRef.current[newOptId]) {
          localDeltaRef.current[newOptId] = undefined; return
        }
        if (payload.eventType === 'INSERT' && localDeltaRef.current[newOptId]) {
          localDeltaRef.current[newOptId] = undefined; return
        }

        if (payload.eventType === 'UPDATE') {
          bufferRef.current[oldOptId] = (bufferRef.current[oldOptId] ?? 1) - 1
          bufferRef.current[newOptId] = (bufferRef.current[newOptId] ?? 0) + 1
        } else if (payload.eventType === 'INSERT') {
          bufferRef.current[newOptId] = (bufferRef.current[newOptId] ?? 0) + 1
        } else if (payload.eventType === 'DELETE') {
          bufferRef.current[oldOptId] = (bufferRef.current[oldOptId] ?? 1) - 1
        }
        clearTimeout(timerRef.current)
        timerRef.current = setTimeout(flush, DEBOUNCE_MS)
      })
      .subscribe()

    return () => {
      clearTimeout(timerRef.current)
      supabase.removeChannel(channel)
    }
  }, [pollId])

  const refresh = async () => {
    try {
      const { data } = await supabase.from('votes').select('option_id').eq('poll_id', pollId)
      if (!data) return
      const counts = {}
      optionsRef.current.forEach(o => { counts[o.id] = 0 })
      data.forEach(v => { if (counts[v.option_id] !== undefined) counts[v.option_id]++ })
      bufferRef.current = counts
      setVoteCounts(counts)
    } catch (e) {
      console.warn('[useVoteCounts] refresh failed', e.message)
    }
  }

  const applyOptimistic = (oldId, newId) => {
    localDeltaRef.current[newId] = true
    bufferRef.current = { ...bufferRef.current }
    if (oldId) bufferRef.current[oldId] = (bufferRef.current[oldId] ?? 1) - 1
    bufferRef.current[newId] = (bufferRef.current[newId] ?? 0) + 1
    setVoteCounts({ ...bufferRef.current })
  }

  const revertOptimistic = (oldId, newId) => {
    localDeltaRef.current[newId] = undefined
    bufferRef.current = { ...bufferRef.current }
    if (oldId) bufferRef.current[oldId] = (bufferRef.current[oldId] ?? 0) + 1
    bufferRef.current[newId] = (bufferRef.current[newId] ?? 1) - 1
    setVoteCounts({ ...bufferRef.current })
  }

  return { voteCounts, applyOptimistic, revertOptimistic, refresh }
}
