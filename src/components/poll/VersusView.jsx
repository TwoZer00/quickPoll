import { Box, Typography } from '@mui/material'
import { LocalFireDepartment } from '@mui/icons-material'
import { alpha } from '@mui/material/styles'
import { useSpring, animated, useTransition } from '@react-spring/web'
import PropTypes from 'prop-types'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

const BAR_HEIGHT = 120
const WINNER_THRESHOLD = 10

function usePlusBumps (count) {
  const prevRef = useRef(count)
  const [bumps, setBumps] = useState([])
  useEffect(() => {
    const diff = count - prevRef.current
    if (diff > 0) {
      const id = Date.now()
      setBumps(b => [...b, { id, diff }])
      setTimeout(() => setBumps(b => b.filter(x => x.id !== id)), 1100)
    }
    prevRef.current = count
  }, [count])
  return bumps
}

function useFlash (count) {
  const prevRef = useRef(count)
  const [flash, setFlash] = useState(false)
  useEffect(() => {
    if (count > prevRef.current) {
      setFlash(true)
      setTimeout(() => setFlash(false), 300)
    }
    prevRef.current = count
  }, [count])
  return flash
}

function useShake (value) {
  const prevRef = useRef(value)
  const [shake, setShake] = useState(false)
  useEffect(() => {
    if (value !== prevRef.current) {
      setShake(true)
      setTimeout(() => setShake(false), 400)
    }
    prevRef.current = value
  }, [value])
  return shake
}

function useStreak (countA, countB) {
  const prevA = useRef(countA)
  const prevB = useRef(countB)
  const [streak, setStreak] = useState({ side: null, count: 0 })
  useEffect(() => {
    const diffA = countA - prevA.current
    const diffB = countB - prevB.current
    if (diffA > 0 && diffB === 0) {
      setStreak(s => ({ side: 'left', count: s.side === 'left' ? s.count + diffA : diffA }))
    } else if (diffB > 0 && diffA === 0) {
      setStreak(s => ({ side: 'right', count: s.side === 'right' ? s.count + diffB : diffB }))
    }
    prevA.current = countA
    prevB.current = countB
  }, [countA, countB])
  return streak
}

function PlusBumps ({ bumps, side }) {
  const transitions = useTransition(bumps, {
    keys: b => b.id,
    from: { opacity: 1, y: 0 },
    enter: { opacity: 0, y: -40 },
    config: { duration: 900 }
  })
  return transitions((style, item) => (
    <animated.div style={{
      position: 'absolute',
      bottom: 8,
      ...(side === 'left' ? { left: 16 } : { right: 16 }),
      pointerEvents: 'none',
      zIndex: 10,
      opacity: style.opacity,
      transform: style.y.to(v => `translateY(${v}px) scale(${style.opacity.to(o => 0.8 + o * 0.4)})`)
    }}
    >
      <Typography variant='body1' fontWeight={900} sx={{ color: '#fff', fontSize: '1.4rem', textShadow: '0 0 12px rgba(255,255,255,0.8), 0 2px 6px rgba(0,0,0,0.6)' }}>
        +{item.diff}
      </Typography>
    </animated.div>
  ))
}
PlusBumps.propTypes = { bumps: PropTypes.array.isRequired, side: PropTypes.string.isRequired }

export default function VersusView ({ options, voteCounts, width = '100%', height = BAR_HEIGHT }) {
  const { t } = useTranslation()
  const [a, b] = options
  const countA = voteCounts[a?.id] ?? 0
  const countB = voteCounts[b?.id] ?? 0
  const total = countA + countB

  const pctA = useMemo(() => (total === 0 ? 50 : Math.round((countA / total) * 100)), [countA, total])
  const pctB = total === 0 ? 50 : 100 - pctA

  const colorA = a?.color || '#3949ab'
  const colorB = b?.color || '#e53935'

  const isWinnerA = pctA - pctB >= WINNER_THRESHOLD
  const isWinnerB = pctB - pctA >= WINNER_THRESHOLD

  const springA = useSpring({ width: pctA, config: { tension: 120, friction: 18 } })
  const pctSpringA = useSpring({ value: pctA, config: { tension: 120, friction: 18 } })
  const pctSpringB = useSpring({ value: pctB, config: { tension: 120, friction: 18 } })

  const bumpsA = usePlusBumps(countA)
  const bumpsB = usePlusBumps(countB)
  const flashA = useFlash(countA)
  const flashB = useFlash(countB)
  const shakeA = useShake(isWinnerA)
  const shakeB = useShake(isWinnerB)
  const streak = useStreak(countA, countB)

  return (
    <Box sx={{ position: 'relative', width, height }}>
      {/* bar backgrounds with image or color */}
      <Box sx={{ position: 'absolute', inset: 0, borderRadius: 2, overflow: 'hidden', display: 'flex' }}>
        {/* left half */}
        <animated.div style={{ width: springA.width.to(v => `${v}%`), flexShrink: 0, position: 'relative', overflow: 'hidden' }}>
          <Box sx={{
            position: 'absolute',
            inset: 0,
            animation: shakeA ? 'vsShake 0.4s ease' : 'none',
            '@keyframes vsShake': { '0%,100%': { transform: 'translateX(0)' }, '20%': { transform: 'translateX(-4px)' }, '40%': { transform: 'translateX(4px)' }, '60%': { transform: 'translateX(-3px)' }, '80%': { transform: 'translateX(3px)' } }
          }}
          />
          {a?.image && (
            <Box
              component='img' src={a.image} alt='' aria-hidden sx={{
                position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'
              }}
            />
          )}
          <Box sx={{
            position: 'absolute',
            inset: 0,
            background: a?.image
              ? `linear-gradient(135deg, ${alpha(colorA, 0.75)} 0%, ${alpha(colorA, 0.55)} 100%)`
              : colorA
          }}
          />
          {/* watermark initial */}
          {!a?.image && (
            <Typography sx={{
              position: 'absolute',
              right: 8,
              bottom: -8,
              fontSize: '5rem',
              fontWeight: 900,
              lineHeight: 1,
              color: alpha('#fff', 0.12),
              userSelect: 'none',
              pointerEvents: 'none'
            }}
            >
              {a?.title?.charAt(0).toUpperCase()}
            </Typography>
          )}
          {/* flash overlay */}
          {flashA && <Box sx={{ position: 'absolute', inset: 0, bgcolor: 'rgba(255,255,255,0.35)', zIndex: 2, pointerEvents: 'none', animation: 'vsFlash 0.3s ease-out', '@keyframes vsFlash': { '0%': { opacity: 1 }, '100%': { opacity: 0 } } }} />}
          {/* winner pulse */}
          {isWinnerA && (
            <Box sx={{
              position: 'absolute',
              inset: 0,
              borderRadius: 'inherit',
              boxShadow: `inset 0 0 0 2px ${alpha('#fff', 0.6)}`,
              animation: 'vsWinnerPulse 1.8s ease-in-out infinite',
              '@keyframes vsWinnerPulse': {
                '0%,100%': { opacity: 1 },
                '50%': { opacity: 0.3 }
              }
            }}
            />
          )}
        </animated.div>

        {/* right half */}
        <Box sx={{
          flex: 1,
          position: 'relative',
          overflow: 'hidden',
          animation: shakeB ? 'vsShake 0.4s ease' : 'none',
          '@keyframes vsShake': {
            '0%,100%': { transform: 'translateX(0)' },
            '20%': { transform: 'translateX(-4px)' },
            '40%': { transform: 'translateX(4px)' },
            '60%': { transform: 'translateX(-3px)' },
            '80%': { transform: 'translateX(3px)' }
          }
        }}
        >
          {b?.image && (
            <Box
              component='img' src={b.image} alt='' aria-hidden sx={{
                position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'
              }}
            />
          )}
          <Box sx={{
            position: 'absolute',
            inset: 0,
            background: b?.image
              ? `linear-gradient(135deg, ${alpha(colorB, 0.55)} 0%, ${alpha(colorB, 0.75)} 100%)`
              : colorB
          }}
          />
          {!b?.image && (
            <Typography sx={{
              position: 'absolute',
              left: 8,
              bottom: -8,
              fontSize: '5rem',
              fontWeight: 900,
              lineHeight: 1,
              color: alpha('#fff', 0.12),
              userSelect: 'none',
              pointerEvents: 'none'
            }}
            >
              {b?.title?.charAt(0).toUpperCase()}
            </Typography>
          )}
          {/* flash overlay */}
          {flashB && <Box sx={{ position: 'absolute', inset: 0, bgcolor: 'rgba(255,255,255,0.35)', zIndex: 2, pointerEvents: 'none', animation: 'vsFlash 0.3s ease-out', '@keyframes vsFlash': { '0%': { opacity: 1 }, '100%': { opacity: 0 } } }} />}
          {isWinnerB && (
            <Box sx={{
              position: 'absolute',
              inset: 0,
              borderRadius: 'inherit',
              boxShadow: `inset 0 0 0 2px ${alpha('#fff', 0.6)}`,
              animation: 'vsWinnerPulse 1.8s ease-in-out infinite',
              '@keyframes vsWinnerPulse': {
                '0%,100%': { opacity: 1 },
                '50%': { opacity: 0.3 }
              }
            }}
            />
          )}
        </Box>
      </Box>

      {/* animated divider line */}
      <animated.div style={{
        position: 'absolute',
        top: 0,
        bottom: 0,
        width: 3,
        background: 'rgba(255,255,255,0.9)',
        boxShadow: '0 0 8px 3px rgba(255,255,255,0.6)',
        left: springA.width.to(v => `calc(${v}% - 1px)`),
        zIndex: 3,
        pointerEvents: 'none'
      }}
      />

      {/* labels */}
      <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', px: 2, gap: 1, pointerEvents: 'none' }}>
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', minWidth: 0 }}>
          <Typography
            variant='h5' fontWeight={900} sx={{
              color: '#fff',
              lineHeight: 1,
              textShadow: '0 1px 6px rgba(0,0,0,0.4)',
              ...(isWinnerA && { animation: 'vsPctPulse 1.8s ease-in-out infinite', '@keyframes vsPctPulse': { '0%,100%': { transform: 'scale(1)' }, '50%': { transform: 'scale(1.12)' } } })
            }}
          >
            <animated.span>{pctSpringA.value.to(v => `${Math.round(v)}%`)}</animated.span>
          </Typography>
          <Typography variant='body2' fontWeight={600} noWrap sx={{ color: alpha('#fff', 0.9), textShadow: '0 1px 4px rgba(0,0,0,0.4)', maxWidth: '100%' }}>
            {a?.title}
          </Typography>
          <Typography variant='caption' sx={{ color: alpha('#fff', 0.7), textShadow: '0 1px 4px rgba(0,0,0,0.4)' }}>
            {t('poll.versusVotes', { n: countA })}
          </Typography>
          {streak.side === 'left' && streak.count >= 3 && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25, mt: 0.25 }}>
              <LocalFireDepartment sx={{ fontSize: 14, color: '#ff9800' }} />
              <Typography variant='caption' fontWeight={900} sx={{ color: '#ff9800', textShadow: '0 1px 4px rgba(0,0,0,0.4)', fontSize: '0.65rem' }}>{streak.count}</Typography>
            </Box>
          )}
        </Box>

        {/* VS badge */}
        <Box sx={{
          bgcolor: 'background.paper',
          borderRadius: '50%',
          width: 32,
          height: 32,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          boxShadow: 2,
          zIndex: 4,
          pointerEvents: 'auto'
        }}
        >
          <Typography variant='caption' fontWeight={900} sx={{ fontSize: '0.6rem', letterSpacing: 0.5 }}>VS</Typography>
        </Box>

        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', minWidth: 0 }}>
          <Typography
            variant='h5' fontWeight={900} sx={{
              color: '#fff',
              lineHeight: 1,
              textShadow: '0 1px 6px rgba(0,0,0,0.4)',
              ...(isWinnerB && { animation: 'vsPctPulse 1.8s ease-in-out infinite', '@keyframes vsPctPulse': { '0%,100%': { transform: 'scale(1)' }, '50%': { transform: 'scale(1.12)' } } })
            }}
          >
            <animated.span>{pctSpringB.value.to(v => `${Math.round(v)}%`)}</animated.span>
          </Typography>
          <Typography variant='body2' fontWeight={600} noWrap sx={{ color: alpha('#fff', 0.9), textShadow: '0 1px 4px rgba(0,0,0,0.3)', maxWidth: '100%' }}>
            {b?.title}
          </Typography>
          <Typography variant='caption' sx={{ color: alpha('#fff', 0.7), textShadow: '0 1px 4px rgba(0,0,0,0.4)' }}>
            {t('poll.versusVotes', { n: countB })}
          </Typography>
          {streak.side === 'right' && streak.count >= 3 && (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25, mt: 0.25 }}>
              <LocalFireDepartment sx={{ fontSize: 14, color: '#ff9800' }} />
              <Typography variant='caption' fontWeight={900} sx={{ color: '#ff9800', textShadow: '0 1px 4px rgba(0,0,0,0.4)', fontSize: '0.65rem' }}>{streak.count}</Typography>
            </Box>
          )}
        </Box>
      </Box>

      <PlusBumps bumps={bumpsA} side='left' />
      <PlusBumps bumps={bumpsB} side='right' />
    </Box>
  )
}

VersusView.propTypes = {
  options: PropTypes.array.isRequired,
  voteCounts: PropTypes.object.isRequired,
  width: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  height: PropTypes.oneOfType([PropTypes.number, PropTypes.string])
}
