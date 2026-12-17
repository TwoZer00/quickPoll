/* eslint-disable no-undef */
const CRAWLER_RE = /bot|crawl|slurp|spider|mediapartners|facebookexternalhit|twitterbot|whatsapp|telegram|discord|slack|linkedin/i
const SUPABASE_URL = Deno.env.get('VITE_SUPABASE_URL')
const SUPABASE_ANON_KEY = Deno.env.get('VITE_SUPABASE_ANON_KEY')
const BASE_URL = 'https://quickpoll.twozer00.dev'

export default async (request, context) => {
  const ua = request.headers.get('user-agent') || ''
  if (!CRAWLER_RE.test(ua)) return context.next()

  const url = new URL(request.url)
  const match = url.pathname.match(/\/(?:en|es)\/poll\/([a-f0-9-]{36})/)
  if (!match) return context.next()

  const id = match[1]

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/polls?id=eq.${id}&select=title,created_at`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }
    })
    const [poll] = await res.json()
    if (!poll) return context.next()

    const title = `${poll.title} — QuickPoll`
    const description = 'Vote on this poll and see live results. No sign-up required.'
    const pollUrl = `${BASE_URL}${url.pathname}`

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
  <meta name="description" content="${description}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${pollUrl}">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${description}">
</head>
<body>
  <h1>${poll.title}</h1>
  <p>${description}</p>
  <a href="${pollUrl}">Vote now</a>
</body>
</html>`

    return new Response(html, { headers: { 'content-type': 'text/html;charset=UTF-8' } })
  } catch {
    return context.next()
  }
}

export const config = { path: '/:lang/poll/:id' }
