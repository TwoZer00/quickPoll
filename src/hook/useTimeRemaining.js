import { useEffect, useRef, useState } from 'react'
import dayjs from 'dayjs'

export default function useTimeRemaining (createdAtMs, durationMinutes, onExpire) {
  const [duration, setDuration] = useState()
  const onExpireRef = useRef(onExpire)
  useEffect(() => { onExpireRef.current = onExpire }, [onExpire])

  useEffect(() => {
    if (!createdAtMs || durationMinutes == null) return
    const durationSeconds = durationMinutes * 60
    const calc = () => durationSeconds - dayjs().diff(dayjs(createdAtMs), 's')
    const d = calc()
    setDuration(Math.max(d, 0))
    if (d <= 0) { onExpireRef.current?.(); return }
    const interval = setInterval(() => {
      const d = calc()
      setDuration(Math.max(d, 0))
      if (d <= 0) { clearInterval(interval); onExpireRef.current?.() }
    }, 1000)
    return () => clearInterval(interval)
  }, [createdAtMs, durationMinutes])

  return duration
}
