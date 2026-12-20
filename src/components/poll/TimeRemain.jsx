import { useEffect, useState } from 'react'
import { Chip, Skeleton } from '@mui/material'
import { TimerOutlined } from '@mui/icons-material'
import { PropTypes } from 'prop-types'
import { useTranslation } from 'react-i18next'
import dayjs from 'dayjs'

export default function TimeRemain ({ date, setDuration, durationMinutes = 30 }) {
  const { t } = useTranslation()
  const [diff, setDiff] = useState()
  const durationSeconds = durationMinutes * 60

  useEffect(() => {
    const calc = () => durationSeconds - dayjs().diff(dayjs(date), 's')
    const d = calc()
    setDiff(Math.max(d, 0))
    if (d <= 0) return
    const interval = setInterval(() => {
      const d = calc()
      setDiff(Math.max(d, 0))
      if (d <= 0) clearInterval(interval)
    }, 1000)
    return () => clearInterval(interval)
  }, [date, durationSeconds])

  useEffect(() => {
    if (diff != null) setDuration(diff)
  }, [diff, setDuration])

  const formatTime = (d) => {
    if (d > 86400) return t('time.dayLeft', { d: Math.floor(d / 86400), h: Math.floor((d % 86400) / 3600) })
    if (d > 3600) return t('time.hourLeft', { h: Math.floor(d / 3600), m: Math.floor((d % 3600) / 60) })
    if (d > 60) return t('time.minLeft', { n: Math.floor(d / 60) })
    return t('time.secLeft', { n: d })
  }

  if (date && diff != null) {
    return (
      <Chip
        icon={<TimerOutlined />} label={formatTime(diff)} size='small' variant='outlined'
        role='timer' aria-live='polite'
        sx={{ alignSelf: 'flex-start' }}
      />
    )
  } else {
    return (
      <Skeleton variant='rounded' width={100} height={24} sx={{ borderRadius: 3 }} />
    )
  }
}

TimeRemain.propTypes = {
  date: PropTypes.number,
  setDuration: PropTypes.func.isRequired,
  durationMinutes: PropTypes.number
}
