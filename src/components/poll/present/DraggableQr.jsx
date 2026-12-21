import { Box, IconButton, Stack, Typography } from '@mui/material'
import { Add, Remove } from '@mui/icons-material'
import { useState, useRef, useEffect, useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { QRCodeCanvas } from 'qrcode.react'
import PropTypes from 'prop-types'

const QR_MIN = 80
const QR_MAX = 320
const QR_DEFAULT = 160

export default function DraggableQr ({ url }) {
  const { t } = useTranslation()
  const [pos, setPos] = useState(null)
  const [size, setSize] = useState(QR_DEFAULT)
  const [showHint, setShowHint] = useState(true)
  const containerRef = useRef(null)
  const dragging = useRef(false)
  const dragOffset = useRef({ x: 0, y: 0 })
  const posRef = useRef(pos)
  const sizeRef = useRef(size)

  useEffect(() => { posRef.current = pos }, [pos])
  useEffect(() => { sizeRef.current = size }, [size])
  useEffect(() => {
    const timer = setTimeout(() => setShowHint(false), 4000)
    return () => clearTimeout(timer)
  }, [])

  const onMouseDown = useCallback((e) => {
    e.preventDefault()
    const el = containerRef.current
    if (!el) return
    if (!posRef.current) {
      const rect = el.getBoundingClientRect()
      const parent = el.parentElement.getBoundingClientRect()
      setPos({ x: rect.left - parent.left, y: rect.top - parent.top })
      dragOffset.current = { x: e.clientX - (rect.left - parent.left), y: e.clientY - (rect.top - parent.top) }
    } else {
      dragOffset.current = { x: e.clientX - posRef.current.x, y: e.clientY - posRef.current.y }
    }
    dragging.current = true
    const onMove = (ev) => {
      if (!dragging.current) return
      const parent = containerRef.current?.parentElement
      if (!parent) return
      const { width, height } = parent.getBoundingClientRect()
      const x = Math.max(0, Math.min(ev.clientX - dragOffset.current.x, width - sizeRef.current - 16))
      const y = Math.max(0, Math.min(ev.clientY - dragOffset.current.y, height - sizeRef.current - 16))
      setPos({ x, y })
    }
    const onUp = () => {
      dragging.current = false
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
    }
    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  }, [])

  const onWheel = useCallback((e) => {
    e.preventDefault()
    setSize(s => Math.max(QR_MIN, Math.min(QR_MAX, s - Math.sign(e.deltaY) * 16)))
  }, [])

  return (
    <Box
      ref={containerRef}
      onMouseDown={onMouseDown}
      onWheel={onWheel}
      sx={{
        position: 'absolute',
        ...(pos ? { left: pos.x, top: pos.y } : { bottom: 24, right: 24 }),
        p: 1.5,
        bgcolor: '#fff',
        borderRadius: 3,
        boxShadow: 8,
        cursor: 'grab',
        userSelect: 'none',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 0.75,
        zIndex: 10,
        '&:active': { cursor: 'grabbing' }
      }}
    >
      <QRCodeCanvas value={url} size={size} />
      <Stack direction='row' alignItems='center' justifyContent='center' gap={0.5}>
        <IconButton size='small' onClick={(e) => { e.stopPropagation(); setSize(s => Math.max(QR_MIN, s - 24)) }} sx={{ color: 'text.disabled', p: 0.25 }}>
          <Remove sx={{ fontSize: 14 }} />
        </IconButton>
        <IconButton size='small' onClick={(e) => { e.stopPropagation(); setSize(s => Math.min(QR_MAX, s + 24)) }} sx={{ color: 'text.disabled', p: 0.25 }}>
          <Add sx={{ fontSize: 14 }} />
        </IconButton>
      </Stack>
      {showHint && (
        <Box
          onClick={(e) => { e.stopPropagation(); setShowHint(false) }}
          sx={{
            position: 'absolute',
            inset: 0,
            borderRadius: 3,
            bgcolor: 'rgba(0,0,0,0.72)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1,
            cursor: 'pointer',
            animation: 'fadeOut 0.5s ease 3.5s forwards',
            '@keyframes fadeOut': { to: { opacity: 0, pointerEvents: 'none' } }
          }}
        >
          {[{ icon: '✥', text: t('present.qrDragHint') }, { icon: '+', text: t('present.qrResizeHint') }].map(({ icon, text }) => (
            <Stack key={text} direction='row' alignItems='center' gap={1}>
              <Typography sx={{ fontSize: 14, color: '#fff', fontWeight: 700, minWidth: 20, textAlign: 'center' }}>{icon}</Typography>
              <Typography variant='caption' sx={{ color: 'rgba(255,255,255,0.85)', whiteSpace: 'nowrap' }}>{text}</Typography>
            </Stack>
          ))}
          <Typography variant='caption' sx={{ color: 'rgba(255,255,255,0.4)', mt: 0.5, fontSize: '0.6rem' }}>{t('present.qrDismiss')}</Typography>
        </Box>
      )}
    </Box>
  )
}
DraggableQr.propTypes = { url: PropTypes.string.isRequired }
