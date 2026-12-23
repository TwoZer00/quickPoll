import { useEffect, useRef, useState } from 'react'
import { PropTypes } from 'prop-types'
import { useTranslation } from 'react-i18next'

const DEFAULT_SIZE = 220

const toData = (options, counts) => {
  const total = options.reduce((s, o) => s + (counts[o.id] || 0), 0)
  if (total === 0) return { segments: [], all: [] }
  let offset = 0
  const withValues = options.map(opt => ({ id: opt.id, title: opt.title, image: opt.image, value: counts[opt.id] || 0, color: opt.color }))
  const segments = withValues
    .filter(d => d.value > 0)
    .map(d => {
      const fraction = d.value / total
      const seg = { ...d, fraction, offset }
      offset += fraction
      return seg
    })
  const all = withValues.map(d => ({ ...d, fraction: d.value / total }))
  return { segments, all }
}

const PieChartView = ({ options, voteCounts, size = DEFAULT_SIZE }) => {
  const STROKE = 32
  const R = (size - STROKE) / 2
  const CIRCUMFERENCE = 2 * Math.PI * R
  const CENTER = size / 2
  const { t } = useTranslation()
  const [hovered, setHovered] = useState(null)
  const [mounted, setMounted] = useState(false)
  const data = toData(options, voteCounts)
  const [containerWidth, setContainerWidth] = useState(0)
  const containerRef = useRef(null)

  useEffect(() => {
    const raf = requestAnimationFrame(() => setMounted(true))
    return () => cancelAnimationFrame(raf)
  }, [])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setContainerWidth(entry.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const total = data.segments.reduce((s, d) => s + d.value, 0)
  const h = hovered != null ? data.segments[hovered] : null
  const sorted = [...data.all].sort((a, b) => b.value - a.value)
  const compact = containerWidth > 0 && containerWidth < size + 150
  const fs = compact ? 11 : 12

  return (
    <div ref={containerRef} style={{ display: 'flex', alignItems: 'flex-start', gap: 16, overflow: 'hidden' }}>
      <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
        <svg
          width={size} height={size}
          role='img'
          aria-label={data.segments.map(s => `${s.title}: ${Math.round(s.fraction * 100)}%`).join(', ')}
        >
          <title>{data.segments.map(s => `${s.title}: ${Math.round(s.fraction * 100)}%`).join(', ')}</title>
          {data.segments.map((seg, i) => {
            const dash = mounted ? seg.fraction * CIRCUMFERENCE : 0
            const gap = mounted ? CIRCUMFERENCE - dash : CIRCUMFERENCE
            const rotation = seg.offset * 360 - 90
            return (
              <circle
                key={seg.id}
                cx={CENTER} cy={CENTER} r={R}
                fill='none'
                stroke={seg.color}
                strokeWidth={STROKE}
                strokeDasharray={`${dash} ${gap}`}
                strokeDashoffset={CIRCUMFERENCE / 4}
                tabIndex={0}
                aria-label={`${seg.title}: ${Math.round(seg.fraction * 100)}%, ${seg.value} ${t('chart.votes')}`}
                style={{
                  transformOrigin: `${CENTER}px ${CENTER}px`,
                  transform: `rotate(${rotation}deg)`,
                  transition: mounted ? `stroke-dasharray 0.5s ease ${i * 80}ms` : 'none',
                  outline: 'none'
                }}
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(i)}
                onBlur={() => setHovered(null)}
              />
            )
          })}
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
          {h
            ? (
              <>
                {h.image
                  ? <img src={h.image} alt={h.title} style={{ width: size * 0.32, height: size * 0.32, borderRadius: 8, objectFit: 'cover' }} />
                  : <span style={{ fontSize: size * 0.1, fontWeight: 700, color: h.color }}>{Math.round(h.fraction * 100)}%</span>}
                {!h.image && <span style={{ fontSize: size * 0.055, color: '#888', maxWidth: size * 0.4, textAlign: 'center', lineHeight: 1.2 }}>{h.title}</span>}
              </>
              )
            : (
              <>
                <span style={{ fontSize: size * 0.12, fontWeight: 700 }}>{total}</span>
                <span style={{ fontSize: size * 0.055, color: '#888' }}>{t('chart.votes')}</span>
              </>
              )}
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minWidth: 0, maxHeight: size, overflowY: 'auto', overflowX: 'hidden', paddingRight: 4, scrollbarWidth: 'thin', scrollbarColor: 'rgba(128,128,128,0.25) transparent' }}>
        {sorted.map((seg) => (
          <div key={seg.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: compact ? 8 : 10, height: compact ? 8 : 10, borderRadius: '50%', backgroundColor: seg.color, flexShrink: 0 }} />
            {!compact && seg.image && <img src={seg.image} alt={seg.title} style={{ width: 28, height: 28, borderRadius: 4, objectFit: 'cover', flexShrink: 0 }} />}
            <span style={{ fontSize: fs, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{seg.title}</span>
            <span style={{ fontSize: fs, color: '#888', whiteSpace: 'nowrap' }}>{Math.round(seg.fraction * 100)}%{!compact && ` · ${seg.value} ${t('chart.votes')}`}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

PieChartView.displayName = 'PieChartView'

PieChartView.propTypes = {
  options: PropTypes.array.isRequired,
  voteCounts: PropTypes.object.isRequired,
  size: PropTypes.number
}

export default PieChartView
