import { useState, useRef, useEffect } from 'react'
import { Box, Typography } from '@mui/material'
import { useTranslation } from 'react-i18next'
import PropTypes from 'prop-types'

export default function CollapsibleDescription ({ text }) {
  const { t } = useTranslation()
  const [expanded, setExpanded] = useState(false)
  const [clamped, setClamped] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    setClamped(el.scrollHeight > el.clientHeight + 2)
  }, [text])

  if (!text) return null

  return (
    <Box>
      <Typography
        ref={ref}
        variant='body2'
        color='text.secondary'
        sx={{
          wordBreak: 'break-word',
          overflow: 'hidden',
          display: '-webkit-box',
          WebkitBoxOrient: 'vertical',
          WebkitLineClamp: expanded ? 'unset' : 2
        }}
      >
        {text}
      </Typography>
      {clamped && (
        <Typography
          component='button'
          variant='caption'
          color='primary'
          onClick={() => setExpanded(v => !v)}
          aria-expanded={expanded}
          sx={{ cursor: 'pointer', userSelect: 'none', background: 'none', border: 'none', p: 0, font: 'inherit' }}
        >
          {expanded ? t('poll.showLess') : t('poll.showMore')}
        </Typography>
      )}
    </Box>
  )
}

CollapsibleDescription.propTypes = { text: PropTypes.string }
