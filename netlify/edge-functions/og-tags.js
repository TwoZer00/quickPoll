/* eslint-disable no-undef */
const CRAWLER_RE = /bot|crawl|slurp|spider|mediapartners|facebookexternalhit|twitterbot|whatsapp|telegram|discord|slack|linkedin/i
const SUPABASE_URL = Deno.env.get('VITE_SUPABASE_URL')
const SUPABASE_ANON_KEY = Deno.env.get('VITE_SUPABASE_ANON_KEY')
if (!SUPABASE_URL?.startsWith('https://') || !SUPABASE_ANON_KEY) throw new Error('Invalid Supabase env vars')
const BASE_URL = 'https://quickpoll.twozer00.dev'

const OG_IMAGE = `${BASE_URL}/screenshots/screenshot.png`

function escapeHtml (str) {
  return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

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

    const lang = url.pathname.startsWith('/es/') ? 'es' : 'en'
    const safeTitle = escapeHtml(`${poll.title} — QuickPoll`)
    const description = 'Vote on this poll and see live results. No sign-up required.'
    const pollUrl = `${BASE_URL}${url.pathname}`

    const html = `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <meta name="description" content="${description}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${safeTitle}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${pollUrl}">
  <meta property="og:image" content="${OG_IMAGE}">
  <meta property="og:image:alt" content="${safeTitle}">
  <meta property="og:site_name" content="QuickPoll">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${safeTitle}">
  <meta name="twitter:description" content="${description}">
  <meta name="twitter:image" content="${OG_IMAGE}">
</head>
<body>
  <h1>${escapeHtml(poll.title)}</h1>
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
