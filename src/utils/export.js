export function exportCSV (title, options, voteCounts) {
  const total = Object.values(voteCounts).reduce((a, b) => a + b, 0)
  const rows = [
    ['Option', 'Votes', 'Percentage'],
    ...options.map(o => {
      const count = voteCounts[o.id] || 0
      const pct = total > 0 ? Math.round((count / total) * 100) : 0
      return [o.title, count, `${pct}%`]
    }),
    ['Total', total, '100%']
  ]
  download(title, rows)
}

export function exportWordCloudCSV (title, responses) {
  const map = {}
  responses.forEach(({ response }) => {
    const w = response.trim().toLowerCase()
    if (w) map[w] = (map[w] || 0) + 1
  })
  const sorted = Object.entries(map).sort((a, b) => b[1] - a[1])
  const total = responses.length
  const rows = [
    ['Word', 'Count', 'Percentage'],
    ...sorted.map(([word, count]) => [word, count, `${Math.round((count / total) * 100)}%`]),
    ['Total', total, '100%']
  ]
  download(title, rows)
}

export function exportRankingCSV (title, options, responses) {
  const n = options.length
  const scores = Object.fromEntries(options.map(o => [o.id, 0]))
  const voters = new Set(responses.map(r => r.user_id))
  voters.forEach(userId => {
    const userRanking = responses.filter(r => r.user_id === userId).sort((a, b) => a.position - b.position)
    userRanking.forEach(({ option_id: optionId, position }) => {
      if (scores[optionId] !== undefined) scores[optionId] += (n - position + 1)
    })
  })
  const sorted = options.map(o => ({ ...o, score: scores[o.id] })).sort((a, b) => b.score - a.score)
  const rows = [
    ['Rank', 'Option', 'Borda Score'],
    ...sorted.map((o, i) => [i + 1, o.title, o.score]),
    ['Total voters', voters.size, '']
  ]
  download(title, rows)
}

export function exportRatingCSV (title, responses, scale) {
  const counts = Array.from({ length: scale }, (_, i) => ({ value: i + 1, count: 0 }))
  responses.forEach(({ value }) => { if (counts[value - 1]) counts[value - 1].count++ })
  const total = responses.length
  const avg = total > 0 ? (responses.reduce((s, r) => s + r.value, 0) / total).toFixed(2) : 0
  const rows = [
    ['Value', 'Count', 'Percentage'],
    ...counts.map(({ value, count }) => [value, count, total > 0 ? `${Math.round((count / total) * 100)}%` : '0%']),
    ['Total', total, '100%'],
    ['Average', avg, '']
  ]
  download(title, rows)
}

export function exportQuizSessionCSV (title, questions, userVotes) {
  const rows = [['Question', 'Option', 'Votes', 'Percentage', 'Correct']]
  questions.forEach(q => {
    const opts = q.options ?? []
    const totalVotes = opts.reduce((s, o) => s + Object.values(userVotes).filter(uv => uv[q.id] === o.id).length, 0)
    opts.forEach(o => {
      const count = Object.values(userVotes).filter(uv => uv[q.id] === o.id).length
      const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0
      rows.push([q.title, o.title, count, `${pct}%`, o.is_correct ? 'Yes' : 'No'])
    })
  })
  download(title, rows)
}

function download (title, rows) {
  const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${title.replace(/[^a-z0-9]/gi, '_')}_results.csv`
  a.click()
  URL.revokeObjectURL(url)
}
