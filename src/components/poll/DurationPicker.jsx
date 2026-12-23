import { CalendarMonth } from '@mui/icons-material'
import { Box, Divider, Popover, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from '@mui/material'
import PropTypes from 'prop-types'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { POLL_DURATION_OPTIONS, HOUR_OPTIONS } from '../../const/Const'
import dayjs from 'dayjs'

export default function DurationPicker ({ duration, setDuration }) {
  const { t } = useTranslation()
  const [calendarAnchor, setCalendarAnchor] = useState(null)
  const [selectedDay, setSelectedDay] = useState(null)
  const isCustomDuration = !POLL_DURATION_OPTIONS.includes(duration)

  const DAY_OPTIONS = useMemo(() => Array.from({ length: 7 }, (_, i) => dayjs().add(i, 'day').startOf('day')), [])

  const handleHourSelect = (hour) => {
    const target = selectedDay.hour(hour).minute(0)
    const mins = target.diff(dayjs(), 'minute')
    if (mins > 0) { setDuration(mins); setCalendarAnchor(null); setSelectedDay(null) }
  }

  return (
    <Box display='flex' flexDirection='column' gap={0.75}>
      <Typography variant='caption' color='text.secondary'>{t('create.durationLabel')}</Typography>
      <Box sx={{ display: 'flex', gap: 0.75, alignItems: 'stretch' }}>
        <Box sx={{ overflowX: 'auto', flex: 1, pb: 0.25 }}>
          <ToggleButtonGroup
            value={isCustomDuration ? null : duration} exclusive onChange={(_, v) => v && setDuration(v)} size='small'
            sx={{ '& .MuiToggleButton-root': { border: '1px solid', borderColor: 'divider', textTransform: 'none', py: 0.75, px: 1, whiteSpace: 'nowrap', flexShrink: 0, transition: 'all 0.2s ease' } }}
          >
            {POLL_DURATION_OPTIONS.map(min => {
              const opt = t(`create.durationOptions.${min}`, { returnObjects: true })
              return <ToggleButton key={min} value={min}>{opt.label} · {opt.time}</ToggleButton>
            })}
          </ToggleButtonGroup>
        </Box>
        <Tooltip title={t('create.customDuration')}>
          <ToggleButton
            value='custom' selected={isCustomDuration} size='small'
            onClick={(e) => { setCalendarAnchor(e.currentTarget); setSelectedDay(null) }}
            sx={{ border: '1px solid', borderColor: 'divider', px: 1.5, gap: 0.5, textTransform: 'none', whiteSpace: 'nowrap', flexShrink: 0 }}
          >
            <CalendarMonth fontSize='small' />
            {isCustomDuration && (
              <Typography variant='caption' fontWeight={500}>
                {dayjs().add(duration, 'minute').format('MMM D, HH:mm')}
              </Typography>
            )}
          </ToggleButton>
        </Tooltip>
      </Box>
      <Popover
        open={Boolean(calendarAnchor)} anchorEl={calendarAnchor}
        onClose={() => { setCalendarAnchor(null); setSelectedDay(null) }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Box p={2} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, minWidth: 260 }}>
          <Typography variant='caption' color='text.secondary'>{t('create.customDuration')}</Typography>
          <Box sx={{ display: 'flex', gap: 0.75, overflowX: 'auto', pb: 0.5 }}>
            {DAY_OPTIONS.map(day => (
              <Box
                key={day.valueOf()} onClick={() => setSelectedDay(day)}
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: 48,
                  py: 1,
                  px: 0.5,
                  borderRadius: 2,
                  cursor: 'pointer',
                  border: '1px solid',
                  borderColor: selectedDay?.isSame(day, 'day') ? 'primary.main' : 'divider',
                  bgcolor: selectedDay?.isSame(day, 'day') ? 'primary.main' : 'transparent',
                  color: selectedDay?.isSame(day, 'day') ? 'primary.contrastText' : 'text.primary',
                  transition: 'all 0.15s ease',
                  '&:hover': { borderColor: 'primary.main', bgcolor: selectedDay?.isSame(day, 'day') ? 'primary.dark' : 'action.hover' }
                }}
              >
                <Typography variant='caption' sx={{ opacity: 0.75, fontSize: '0.65rem', textTransform: 'uppercase' }}>{day.format('ddd')}</Typography>
                <Typography variant='body2' fontWeight={600}>{day.format('D')}</Typography>
              </Box>
            ))}
          </Box>
          {selectedDay && (
            <>
              <Divider />
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 0.75 }}>
                {HOUR_OPTIONS.map(h => {
                  const target = selectedDay.hour(h).minute(0)
                  const isPast = target.diff(dayjs(), 'minute') <= 0
                  return (
                    <Box
                      key={h} onClick={() => !isPast && handleHourSelect(h)}
                      sx={{
                        py: 1,
                        borderRadius: 2,
                        border: '1px solid',
                        borderColor: 'divider',
                        textAlign: 'center',
                        cursor: isPast ? 'not-allowed' : 'pointer',
                        opacity: isPast ? 0.3 : 1,
                        '&:hover': !isPast ? { borderColor: 'primary.main', bgcolor: 'action.hover' } : {}
                      }}
                    >
                      <Typography variant='caption' fontWeight={500}>{target.format('HH:mm')}</Typography>
                    </Box>
                  )
                })}
              </Box>
            </>
          )}
        </Box>
      </Popover>
    </Box>
  )
}

DurationPicker.propTypes = {
  duration: PropTypes.number.isRequired,
  setDuration: PropTypes.func.isRequired
}
