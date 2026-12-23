import { useMemo, useState, useEffect, useRef } from 'react'
import PropTypes from 'prop-types'
import { Box } from '@mui/material'
import { useTheme } from '@mui/material/styles'

function buildWordMap (responses) {
  const map = {}
  responses.forEach(({ response }) => {
    const word = response.trim().toLowerCase()
    if (word) map[word] = (map[word] || 0) + 1
  })
  return Object.entries(map)
    .map(([text, count]) => ({ text, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 40)
}

const KEYFRAMES = `
@keyframes wordIn {
  from { opacity: 0; transform: translate(-50%, -50%) scale(0.4); }
  to   { opacity: 1; transform: translate(-50%, -50%) scale(1); }
}
@keyframes wordOut {
  from { opacity: 1; transform: translate(-50%, -50%) scale(1); }
  to   { opacity: 0; transform: translate(-50%, -50%) scale(0.4); }
}
@keyframes wordGrow {
  from { transform: translate(-50%, -50%) scale(1); }
  60%  { transform: translate(-50%, -50%) scale(1.25); }
  to   { transform: translate(-50%, -50%) scale(1); }
}
`

const EXIT_MS = 350
const PADDING = 6
const CALC_H = 400 // max height for spiral calculation

const _canvas = typeof document !== 'undefined' ? document.createElement('canvas') : null
function measureText (text, fontSize) {
  if (!_canvas) return { w: text.length * fontSize * 0.55, h: fontSize * 1.4 }
  const ctx = _canvas.getContext('2d')
  ctx.font = `${fontSize}px Inter, system-ui, sans-serif`
  return { w: ctx.measureText(text).width, h: fontSize * 1.4 }
}

function getFontSizeRange (W) {
  const scale = Math.sqrt(W / 560)
  return [Math.round(12 * scale), Math.round(32 * scale)]
}

function placeWord (text, fontSize, placed, angleOffset, W, H) {
  const { w: ww0 } = measureText(text, fontSize)
  const ww = ww0 + PADDING * 2
  const wh = fontSize * 1.4 + PADDING * 2
  const cx = W / 2
  const cy = H / 2
  const step = 0.25
  const maxSteps = 1200

  for (let i = 0; i < maxSteps; i++) {
    const angle = step * i + angleOffset
    const r = 5 * step * i
    const x = cx + r * Math.cos(angle)
    const y = cy + r * Math.sin(angle) * 0.75
    if (x < ww / 2 || x > W - ww / 2) continue
    if (y < wh / 2 || y > H - wh / 2) continue
    const overlaps = placed.some(p => {
      const { w: pw0 } = measureText(p.text, p.fontSize)
      const pw = pw0 + PADDING * 2
      const ph = p.fontSize * 1.4 + PADDING * 2
      return Math.abs(x - p.x) < (ww + pw) / 2 && Math.abs(y - p.y) < (wh + ph) / 2
    })
    if (!overlaps) return { x, y }
  }

  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 10; col++) {
      const x = (col + 0.5) * (W / 10)
      const y = (row + 0.5) * (H / 8)
      const overlaps = placed.some(p => {
        const { w: pw0 } = measureText(p.text, p.fontSize)
        const pw = pw0 + PADDING * 2
        const ph = p.fontSize * 1.4 + PADDING * 2
        return Math.abs(x - p.x) < (ww + pw) / 2 && Math.abs(y - p.y) < (wh + ph) / 2
      })
      if (!overlaps) return { x, y }
    }
  }
  return null
}

function computePositions (words, max, W, angleOffsets, obstacles = []) {
  const [minSize, maxSize] = getFontSizeRange(W)
  const placed = obstacles.map(w => ({ ...w }))
  const result = []
  for (const w of words) {
    const weight = w.count / max
    const fontSize = Math.round(minSize + weight * (maxSize - minSize))
    const angleOffset = angleOffsets[w.text] ?? Math.random() * Math.PI * 2
    const pos = placeWord(w.text, fontSize, placed, angleOffset, W, CALC_H)
    if (!pos) continue
    placed.push({ ...pos, text: w.text, fontSize })
    result.push({ text: w.text, count: w.count, fontSize, angleOffset, x: pos.x, y: pos.y })
  }
  return result
}

WordCloudView.propTypes = {
  responses: PropTypes.arrayOf(PropTypes.shape({ response: PropTypes.string.isRequired })).isRequired,
  width: PropTypes.number,
  height: PropTypes.number
}

export default function WordCloudView ({ responses, width, height }) {
  const theme = useTheme()
  const containerRef = useRef(null)
  const [W, setW] = useState(560)
  const [words, setWords] = useState([])
  const [dying, setDying] = useState([])
  const [computedH, setComputedH] = useState(200)
  const colorMapRef = useRef({})
  const recentlyGoneRef = useRef({})

  const palette = useMemo(() => [
    theme.palette.primary.main,
    theme.palette.secondary?.main || theme.palette.primary.light,
    theme.palette.success.main,
    theme.palette.warning.main,
    theme.palette.info.main,
    theme.palette.error.main
  ], [theme])

  const incoming = useMemo(() => buildWordMap(responses), [responses])

  // measure only width
  useEffect(() => {
    if (width > 0) { setW(width); return }
    const el = containerRef.current
    if (!el) return
    const measure = () => {
      const w = el.getBoundingClientRect().width || el.offsetWidth
      if (w > 0) setW(w)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [width])

  useEffect(() => {
    if (!W || !incoming.length) return
    const max = Math.max(...incoming.map(w => w.count))

    setWords(prev => {
      const prevMap = Object.fromEntries(prev.map(w => [w.text, w]))
      const angleOffsets = Object.fromEntries(prev.map(w => [w.text, w.angleOffset]))
      const incomingTexts = new Set(incoming.map(w => w.text))

      const gone = prev.filter(w => !incomingTexts.has(w.text))
      gone.forEach(w => { recentlyGoneRef.current[w.text] = { x: w.x, y: w.y, fontSize: w.fontSize } })
      setTimeout(() => { gone.forEach(w => { delete recentlyGoneRef.current[w.text] }) }, EXIT_MS)

      if (gone.length) {
        setDying(d => [...d, ...gone.map(w => ({ text: w.text, fontSize: w.fontSize, x: w.x, y: w.y, colorIdx: colorMapRef.current[w.text] ?? 0 }))])
        setTimeout(() => setDying(d => d.filter(w => !gone.find(g => g.text === w.text))), EXIT_MS)
      }

      const obstacles = Object.values(recentlyGoneRef.current)
      const positioned = computePositions(incoming, max, W, angleOffsets, obstacles)

      // update computed height
      if (positioned.length) {
        const maxY = Math.max(...positioned.map(w => w.y + w.fontSize * 0.7))
        setComputedH(Math.max(200, Math.min(Math.ceil(maxY) + 20, height || CALC_H)))
      }

      positioned.forEach((w, i) => {
        if (colorMapRef.current[w.text] === undefined) colorMapRef.current[w.text] = i % palette.length
      })

      return positioned.map(w => {
        const existing = prevMap[w.text]
        const status = !existing ? 'enter' : existing.count !== w.count ? 'grow' : 'idle'
        return { ...w, status }
      })
    })
  }, [incoming, W, height, palette.length])

  const displayH = height || computedH

  return (
    <>
      <style>{KEYFRAMES}</style>
      <Box
        ref={containerRef}
        role='img'
        aria-label={words.length > 0 ? words.slice(0, 5).map(w => `${w.text} (${w.count})`).join(', ') + (words.length > 5 ? ` and ${words.length - 5} more` : '') : 'No responses yet'}
        sx={{ position: 'relative', width: '100%', height: displayH, overflow: 'hidden', transition: 'height 0.4s ease' }}
      >
        {words.map((w) => {
          const max = Math.max(...words.map(x => x.count), 1)
          const weight = w.count / max
          const color = palette[colorMapRef.current[w.text] ?? 0]
          const label = w.text.length > 16 ? w.text.slice(0, 15) + '…' : w.text
          const animation =
            w.status === 'enter'
              ? 'wordIn 0.35s cubic-bezier(0.34,1.56,0.64,1) both'
              : w.status === 'grow' ? 'wordGrow 0.4s ease both' : 'none'
          return (
            <span
              key={w.text}
              aria-hidden='true'
              title={`${w.text} (${w.count})`}
              style={{
                position: 'absolute',
                left: `${(w.x / W) * 100}%`,
                top: `${(w.y / CALC_H) * 100}%`,
                transform: 'translate(-50%, -50%)',
                fontSize: w.fontSize,
                fontWeight: weight > 0.6 ? 700 : weight > 0.3 ? 600 : 400,
                color,
                lineHeight: 1.3,
                userSelect: 'none',
                whiteSpace: 'nowrap',
                animation,
                transition: 'left 0.4s ease, top 0.4s ease, font-size 0.4s ease'
              }}
            >
              {label}
            </span>
          )
        })}
        {dying.map((w) => {
          const label = w.text.length > 16 ? w.text.slice(0, 15) + '…' : w.text
          return (
            <span
              key={`dying-${w.text}`}
              aria-hidden='true'
              style={{
                position: 'absolute',
                left: `${(w.x / W) * 100}%`,
                top: `${(w.y / CALC_H) * 100}%`,
                transform: 'translate(-50%, -50%)',
                fontSize: w.fontSize,
                color: palette[w.colorIdx],
                lineHeight: 1.3,
                userSelect: 'none',
                whiteSpace: 'nowrap',
                pointerEvents: 'none',
                animation: `wordOut ${EXIT_MS}ms ease both`
              }}
            >
              {label}
            </span>
          )
        })}
      </Box>
    </>
  )
}
