/* eslint-disable no-undef */
const CRAWLER_RE = /bot|crawl|slurp|spider|mediapartners|facebookexternalhit|twitterbot|whatsapp|telegram|discord|slack|linkedin/i
const SUPABASE_URL = Deno.env.get('VITE_SUPABASE_URL')
const SUPABASE_ANON_KEY = Deno.env.get('VITE_SUPABASE_ANON_KEY')
if (!SUPABASE_URL?.startsWith('https://') || !SUPABASE_ANON_KEY) throw new Error('Invalid Supabase env vars')
const BASE_URL = 'https://quickpoll.twozer00.dev'

function escapeHtml (str) {
  return str.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function ogImage (title) {
  // Dynamic OG image via og-image.vercel.app — no extra infrastructure needed
  return `https://og-image.vercel.app/${encodeURIComponent(title)}.png?theme=light&md=0&fontSize=75px&images=https%3A%2F%2Fquickpoll.twozer00.dev%2Ffavicon.svg`
}

async function fetchPoll (id) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/polls?id=eq.${id}&select=title`, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }
  })
  const [row] = await res.json()
  return row ?? null
}

async function fetchQuizSession (id) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/quiz_sessions?id=eq.${id}&select=title`, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }
  })
  const [row] = await res.json()
  return row ?? null
}

function buildHtml ({ lang, title, description, pageUrl, image }) {
  const safeTitle = escapeHtml(title)
  const safeDesc = escapeHtml(description)
  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <meta name="description" content="${safeDesc}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${safeTitle}">
  <meta property="og:description" content="${safeDesc}">
  <meta property="og:url" content="${pageUrl}">
  <meta property="og:image" content="${image}">
  <meta property="og:image:alt" content="${safeTitle}">
  <meta property="og:site_name" content="QuickPoll">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${safeTitle}">
  <meta name="twitter:description" content="${safeDesc}">
  <meta name="twitter:image" content="${image}">
</head>
<body>
  <h1>${escapeHtml(title.replace(' — QuickPoll', ''))}</h1>
  <p>${safeDesc}</p>
  <a href="${pageUrl}">Open on QuickPoll</a>
</body>
</html>`
}

export default async (request, context) => {
  const ua = request.headers.get('user-agent') || ''
  if (!CRAWLER_RE.test(ua)) return context.next()

  const url = new URL(request.url)
  const lang = url.pathname.startsWith('/es/') ? 'es' : 'en'
  const pageUrl = `${BASE_URL}${url.pathname}`

  const pollMatch = url.pathname.match(/\/(?:en|es)\/poll\/([a-f0-9-]{36})/)
  const quizMatch = url.pathname.match(/\/(?:en|es)\/quiz\/([a-f0-9-]{36})/)

  try {
    if (pollMatch) {
      const poll = await fetchPoll(pollMatch[1])
      if (!poll) return context.next()
      const title = `${poll.title} — QuickPoll`
      const description = lang === 'es'
        ? 'Vota en esta encuesta y ve los resultados en tiempo real. Sin registro.'
        : 'Vote on this poll and see live results. No sign-up required.'
      return new Response(buildHtml({ lang, title, description, pageUrl, image: ogImage(title) }), {
        headers: { 'content-type': 'text/html;charset=UTF-8' }
      })
    }

    if (quizMatch) {
      const session = await fetchQuizSession(quizMatch[1])
      if (!session) return context.next()
      const title = `${session.title} — QuickPoll Quiz`
      const description = lang === 'es'
        ? 'Participa en este quiz y ve tu puntuación en tiempo real. Sin registro.'
        : 'Take this quiz and see your score in real time. No sign-up required.'
      return new Response(buildHtml({ lang, title, description, pageUrl, image: ogImage(title) }), {
        headers: { 'content-type': 'text/html;charset=UTF-8' }
      })
    }
  } catch {
    return context.next()
  }

  return context.next()
}

export const config = { path: ['/:lang/poll/:id', '/:lang/quiz/:sessionId'] }
