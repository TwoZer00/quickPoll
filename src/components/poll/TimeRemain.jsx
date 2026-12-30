import { Chip, Skeleton } from '@mui/material'
import { TimerOutlined } from '@mui/icons-material'
import { PropTypes } from 'prop-types'
import { useTranslation } from 'react-i18next'
import useTimeRemaining from '../../hook/useTimeRemaining'

export default function TimeRemain ({ createdAtMs, durationMinutes, onExpire }) {
  const { t } = useTranslation()
  const diff = useTimeRemaining(createdAtMs, durationMinutes, onExpire)

  const formatTime = (d) => {
    if (d > 86400) return t('time.dayLeft', { d: Math.floor(d / 86400), h: Math.floor((d % 86400) / 3600) })
    if (d > 3600) return t('time.hourLeft', { h: Math.floor(d / 3600), m: Math.floor((d % 3600) / 60) })
    if (d > 60) return t('time.minLeft', { n: Math.floor(d / 60) })
    return t('time.secLeft', { n: d })
  }

  if (diff == null) return <Skeleton variant='rounded' width={100} height={24} sx={{ borderRadius: 3 }} />
  return (
    <Chip
      icon={<TimerOutlined />} label={formatTime(diff)} size='small' variant='outlined'
      role='timer' aria-live='polite'
      sx={{ alignSelf: 'flex-start' }}
    />
  )
}

TimeRemain.propTypes = {
  createdAtMs: PropTypes.number,
  durationMinutes: PropTypes.number,
  onExpire: PropTypes.func
}
