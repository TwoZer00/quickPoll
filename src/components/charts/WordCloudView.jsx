/* eslint-disable react/prop-types */
import { useMemo } from 'react'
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

export default function WordCloudView ({ responses }) {
  const theme = useTheme()

  const palette = useMemo(() => [
    theme.palette.primary.main,
    theme.palette.secondary?.main || theme.palette.primary.light,
    theme.palette.success.main,
    theme.palette.warning.main,
    theme.palette.info.main,
    theme.palette.error.main
  ], [theme])

  const words = useMemo(() => buildWordMap(responses), [responses])
  const max = useMemo(() => words.length ? Math.max(...words.map(w => w.count)) : 1, [words])

  if (!words.length) return null

  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, alignItems: 'center', justifyContent: 'center', p: 2 }}>
      {words.map((w, i) => {
        const weight = w.count / max
        const fontSize = Math.round(13 + weight * 22)
        const color = palette[i % palette.length]
        const label = w.text.length > 16 ? w.text.slice(0, 15) + '…' : w.text

        return (
          <span
            key={w.text}
            title={`${w.text} (${w.count})`}
            style={{
              fontSize,
              fontWeight: weight > 0.6 ? 700 : weight > 0.3 ? 600 : 400,
              color,
              lineHeight: 1.3,
              userSelect: 'none',
              whiteSpace: 'nowrap',
              display: 'inline-block'
            }}
          >
            {label}
          </span>
        )
      })}
    </Box>
  )
}
