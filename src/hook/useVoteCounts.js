import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../supabase/init'

const DEBOUNCE_MS = 300

async function fetchCounts (pollId, optionsRef) {
  const { data } = await supabase.from('vote_counts').select('option_id, votes').eq('poll_id', pollId)
  if (!data) return null
  const counts = {}
  optionsRef.current.forEach(o => { counts[o.id] = 0 })
  data.forEach(v => { if (counts[v.option_id] !== undefined) counts[v.option_id] = Number(v.votes) })
  return counts
}

export default function useVoteCounts (pollId, options) {
  const [voteCounts, setVoteCounts] = useState({})
  const optionsRef = useRef(options)
  const timerRef = useRef(null)
  const mountedRef = useRef(true)

  useEffect(() => { optionsRef.current = options }, [options])

  useEffect(() => {
    mountedRef.current = true
    return () => { mountedRef.current = false }
  }, [])

  useEffect(() => {
    if (!pollId || !options.length) return
    let cancelled = false
    fetchCounts(pollId, optionsRef).then(counts => {
      if (!cancelled && counts) setVoteCounts(counts)
    }).catch(() => {})
    return () => { cancelled = true }
  }, [pollId]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!pollId) return

    const refetch = async () => {
      const counts = await fetchCounts(pollId, optionsRef).catch(() => null)
      if (mountedRef.current && counts) setVoteCounts(counts)
    }

    const channelName = `tallies:${pollId}`
    supabase.removeChannel(supabase.channel(channelName))
    const channel = supabase.channel(channelName)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'poll_tallies', filter: `poll_id=eq.${pollId}` }, () => {
        clearTimeout(timerRef.current)
        timerRef.current = setTimeout(refetch, DEBOUNCE_MS)
      })
      .subscribe()

    return () => {
      clearTimeout(timerRef.current)
      supabase.removeChannel(channel)
    }
  }, [pollId])

  const refresh = useCallback(async () => {
    const counts = await fetchCounts(pollId, optionsRef).catch(e => {
      console.warn('[useVoteCounts] refresh failed', e.message)
      return null
    })
    if (mountedRef.current && counts) setVoteCounts(counts)
  }, [pollId])

  const applyOptimistic = (oldId, newId) => {
    setVoteCounts(prev => {
      const next = { ...prev }
      if (oldId) next[oldId] = (next[oldId] ?? 1) - 1
      next[newId] = (next[newId] ?? 0) + 1
      return next
    })
  }

  const revertOptimistic = (oldId, newId) => {
    setVoteCounts(prev => {
      const next = { ...prev }
      if (oldId) next[oldId] = (next[oldId] ?? 0) + 1
      next[newId] = (next[newId] ?? 1) - 1
      return next
    })
  }

  return { voteCounts, applyOptimistic, revertOptimistic, refresh }
}
