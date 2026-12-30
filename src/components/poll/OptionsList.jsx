import { useMemo, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Box, Chip, RadioGroup, Skeleton, Stack, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import { BallotOutlined, CheckCircle, DonutLarge, BarChart as BarChartIcon, HowToVote, CompareArrows } from '@mui/icons-material'
import { PropTypes } from 'prop-types'
import { useTranslation } from 'react-i18next'
import { assignColors } from '../../utils/color'
import Option from './Option'
import PieChartView from '../charts/PieChartView'
import BarChartView from '../charts/BarChartView'
import FadeScroll from '../FadeScroll'
import { POLL_VIEW_OPTIONS } from '../../const/Const'
import VersusView from './VersusView'

const OptionsList = ({ poll, handleChange, option = '', options, voteCounts, disableUrlSync = false, initialView, forceShowResult = false, isVoted = false, onViewChange, pieSize, headerExtra }) => {
  const versusAvailable = poll.versus && options.length === 2
  const [searchParams, setSearchParams] = useSearchParams()
  const { t } = useTranslation()
  const paramView = searchParams.get('resultsOnly')?.toLowerCase()
  const preview = import.meta.env.DEV && searchParams.get('preview') === '1'
  const allViewOptions = useMemo(() => versusAvailable ? [...POLL_VIEW_OPTIONS, 'versus'] : POLL_VIEW_OPTIONS, [versusAvailable])
  const [viewMode, setViewMode] = useState(allViewOptions.includes(paramView) ? paramView : initialView ?? (versusAvailable ? 'versus' : poll.closed ? 'bars' : 'vote'))
  const total = useMemo(() => Object.values(voteCounts).reduce((a, b) => a + b, 0), [voteCounts])
  const coloredOptions = useMemo(() => assignColors(options), [options])
  const showResult = preview || forceShowResult || coloredOptions.some(option => option.voted) || poll.closed
  const dataReady = Object.keys(voteCounts).length === coloredOptions.length
  const pctMap = useMemo(() => {
    if (total === 0) return {}
    const raws = coloredOptions.map(o => ({ id: o.id, exact: (voteCounts[o.id] || 0) / total * 100 }))
    const floored = raws.map(o => ({ ...o, floor: Math.floor(o.exact), remainder: o.exact - Math.floor(o.exact) }))
    let remaining = 100 - floored.reduce((s, o) => s + o.floor, 0)
    floored.sort((a, b) => b.remainder - a.remainder)
    floored.forEach(o => { if (remaining-- > 0) o.floor++ })
    return Object.fromEntries(floored.map(o => [o.id, o.floor]))
  }, [coloredOptions, voteCounts, total])
  const [pieMounted, setPieMounted] = useState(false)
  const [barsMounted, setBarsMounted] = useState(false)

  useEffect(() => {
    if (viewMode === 'pie' && !pieMounted) {
      const raf = requestAnimationFrame(() => setPieMounted(true))
      return () => cancelAnimationFrame(raf)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only trigger on viewMode change; pieMounted intentionally excluded to avoid re-running after mount
  }, [viewMode])

  useEffect(() => {
    if (viewMode === 'bars' && !barsMounted) {
      const raf = requestAnimationFrame(() => setBarsMounted(true))
      return () => cancelAnimationFrame(raf)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only trigger on viewMode change; barsMounted intentionally excluded to avoid re-running after mount
  }, [viewMode])

  const handleViewChange = (_, v) => {
    if (!v) return
    setViewMode(v)
    onViewChange?.(v)
    if (!disableUrlSync) {
      setSearchParams(prev => {
        if (v === 'vote') { prev.delete('resultsOnly') } else { prev.set('resultsOnly', v) }
        return prev
      }, { replace: true })
    }
  }

  const versusMounted = versusAvailable && (viewMode === 'versus' || poll.closed)

  return (
    <>
      {((showResult && total > 0) || headerExtra) && (
        <Stack direction='column' sx={{ flexShrink: 0 }}>
          {showResult && total > 0 && (
            <Stack direction='row' alignItems='center' justifyContent='space-between' gap={1} flexWrap='wrap' sx={{ px: 2.5, pt: 1.5, pb: 1.5 }}>
              <Stack direction='row' alignItems='center' gap={1}>
                <Chip icon={<HowToVote fontSize='small' />} label={<Typography variant='caption' fontWeight={600}>{total}</Typography>} size='small' variant='outlined' />
                {isVoted && !poll.closed && <Chip icon={<CheckCircle fontSize='small' />} label={<Typography variant='caption' fontWeight={600}>{t('poll.voted')}</Typography>} size='small' color='success' variant='outlined' />}
              </Stack>
              <ToggleButtonGroup
                size='small' value={viewMode} exclusive onChange={handleViewChange}
                sx={{ gap: 1, '& .MuiToggleButton-root': { borderRadius: '20px !important', px: 2, minWidth: 48, minHeight: 48, border: '1px solid', borderColor: 'divider' } }}
                aria-label='Results view'
              >
                {!poll.closed && (
                  <ToggleButton
                    value='vote'
                    aria-label='Vote view'
                    sx={!isVoted && forceShowResult && viewMode !== 'vote'
                      ? {
                          position: 'relative',
                          '&::after': {
                            content: '""',
                            position: 'absolute',
                            inset: 0,
                            borderRadius: 'inherit',
                            border: '2px solid',
                            borderColor: 'primary.main',
                            animation: 'ringPulse 1.5s ease-out infinite'
                          },
                          '@keyframes ringPulse': {
                            '0%': { transform: 'scale(1)', opacity: 0.8 },
                            '100%': { transform: 'scale(1.6)', opacity: 0 }
                          }
                        }
                      : {}}
                  >
                    <BallotOutlined fontSize='small' />
                  </ToggleButton>
                )}
                <ToggleButton value='bars' aria-label='Bar chart'><BarChartIcon fontSize='small' /></ToggleButton>
                <ToggleButton value='pie' aria-label='Pie chart'><DonutLarge fontSize='small' /></ToggleButton>
                {versusAvailable && <ToggleButton value='versus' aria-label='Versus'><CompareArrows fontSize='small' /></ToggleButton>}
              </ToggleButtonGroup>
            </Stack>
          )}
          {headerExtra && (
            <Box>{headerExtra}</Box>
          )}
        </Stack>
      )}
      <FadeScroll snap={viewMode === 'vote'} sx={{ px: 2.5, py: 1.5, display: 'flex', flexDirection: 'column', gap: 1 }}>
        <OptionsContent viewMode={viewMode} coloredOptions={coloredOptions} poll={poll} option={option} handleChange={handleChange} voteCounts={voteCounts} total={total} showResult={showResult} dataReady={dataReady} pieMounted={pieMounted} barsMounted={barsMounted} pctMap={pctMap} pieSize={pieSize} versusMounted={versusMounted} />
      </FadeScroll>
    </>
  )
}

function OptionsContent ({ viewMode, coloredOptions, poll, option, handleChange, voteCounts, total, showResult, dataReady, pieMounted, barsMounted, pctMap, pieSize, versusMounted }) {
  const hasImages = coloredOptions.some(opt => opt.image)
  return (
    <>
      <Box sx={{ display: viewMode === 'vote' ? 'block' : 'none' }} aria-hidden={viewMode !== 'vote'}>
        <RadioGroup name='radio-buttons-group' onChange={handleChange} value={option} sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          {coloredOptions.map((opt) => (
            <Option key={opt.id} poll={poll} option={opt} voteCount={voteCounts[opt.id] || 0} total={total} showResult={showResult} cardMode={hasImages} selected={option} pctValue={pctMap[opt.id]} />
          ))}
        </RadioGroup>
      </Box>
      {!dataReady && viewMode === 'pie' && (
        <Box display='flex' justifyContent='center' alignItems='center' height={200}><Skeleton variant='circular' width={160} height={160} /></Box>
      )}
      {showResult && dataReady && pieMounted && (
        <Box sx={{ display: viewMode === 'pie' ? 'block' : 'none' }} aria-hidden={viewMode !== 'pie'}>
          <PieChartView options={coloredOptions} voteCounts={voteCounts} size={pieSize} />
        </Box>
      )}
      {showResult && dataReady && barsMounted && (
        <Box sx={{ display: viewMode === 'bars' ? 'block' : 'none' }} aria-hidden={viewMode !== 'bars'}>
          <BarChartView options={coloredOptions} voteCounts={voteCounts} />
        </Box>
      )}
      {versusMounted && (
        <Box sx={{ display: viewMode === 'versus' ? 'block' : 'none' }} aria-hidden={viewMode !== 'versus'}>
          <VersusView options={coloredOptions} voteCounts={voteCounts} />
        </Box>
      )}
    </>
  )
}

OptionsList.propTypes = {
  options: PropTypes.array.isRequired,
  option: PropTypes.string,
  handleChange: PropTypes.func.isRequired,
  poll: PropTypes.object.isRequired,
  voteCounts: PropTypes.object.isRequired,
  disableUrlSync: PropTypes.bool,
  initialView: PropTypes.string,
  forceShowResult: PropTypes.bool,
  isVoted: PropTypes.bool,
  onViewChange: PropTypes.func,
  pieSize: PropTypes.number,
  headerExtra: PropTypes.node
}

OptionsContent.propTypes = {
  viewMode: PropTypes.string.isRequired,
  coloredOptions: PropTypes.array.isRequired,
  poll: PropTypes.object.isRequired,
  option: PropTypes.string,
  handleChange: PropTypes.func.isRequired,
  voteCounts: PropTypes.object.isRequired,
  total: PropTypes.number.isRequired,
  showResult: PropTypes.bool.isRequired,
  dataReady: PropTypes.bool.isRequired,
  pieMounted: PropTypes.bool.isRequired,
  barsMounted: PropTypes.bool.isRequired,
  pctMap: PropTypes.object.isRequired,
  pieSize: PropTypes.number,
  versusMounted: PropTypes.bool
}

export default OptionsList
