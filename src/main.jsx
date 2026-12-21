import i18n from './i18n/index.js'
import React from 'react'
import ReactDOM from 'react-dom/client'
import { RouterProvider, createBrowserRouter, Navigate, useParams } from 'react-router-dom'
import InitAuth from './pages/InitAuth'
import EmbedLayout from './pages/EmbedLayout'
import PresentLayout from './pages/PresentLayout'
import { getOptions, getPoll, getQuizSession, getQuizSessionStats, getRankingOptions } from './supabase/utils'
import { saveLastPoll } from './utils/storage'
import Error from './pages/Error'
import ErrorBoundary from './components/ErrorBoundary'
import { isPollClosed } from './utils/utils'
import CError from './error/Error'
import { ERROR_CODES, SUPPORTED_LANGS } from './const/Const'
import { Box } from '@mui/material'

import { track } from './utils/analytics'
import QuickPollLogo from './components/QuickPollLogo'
// eslint-disable-next-line react-refresh/only-export-components
const Home = React.lazy(() => import('./pages/Home'))
// eslint-disable-next-line react-refresh/only-export-components
const CreatePoll = React.lazy(() => import('./pages/CreatePoll'))
// eslint-disable-next-line react-refresh/only-export-components
const Poll = React.lazy(() => import('./pages/Poll'))
// eslint-disable-next-line react-refresh/only-export-components
const Terms = React.lazy(() => import('./pages/Terms'))
// eslint-disable-next-line react-refresh/only-export-components
const Privacy = React.lazy(() => import('./pages/Privacy'))
// eslint-disable-next-line react-refresh/only-export-components
const EmbedPoll = React.lazy(() => import('./pages/EmbedPoll'))
// eslint-disable-next-line react-refresh/only-export-components
const PresentPoll = React.lazy(() => import('./pages/PresentPoll'))
// eslint-disable-next-line react-refresh/only-export-components
const QuizSession = React.lazy(() => import('./pages/QuizSession'))
// eslint-disable-next-line react-refresh/only-export-components
const PresentQuizSession = React.lazy(() => import('./pages/PresentQuizSession'))

function detectLang () {
  // Reading localStorage directly here is intentional: i18n is not yet initialized
  // at this point (called before React renders), so i18n.language is unavailable.
  const saved = localStorage.getItem('i18nextLng')
  if (saved && SUPPORTED_LANGS.includes(saved)) return saved
  const browser = navigator.language?.slice(0, 2)
  return SUPPORTED_LANGS.includes(browser) ? browser : 'en'
}

function detectTarget () {
  const lang = detectLang()
  const isPwa = window.matchMedia('(display-mode: standalone)').matches
  return isPwa ? `/${lang}/create` : `/${lang}`
}

// eslint-disable-next-line react-refresh/only-export-components
function PollLoader () {
  return (
    <Box sx={{ display: 'flex', flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <QuickPollLogo size='lg' loading />
    </Box>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
function PollWrapper () {
  const { id } = useParams()
  return <Poll key={id} />
}

const pollLoader = async ({ params }) => {
  try {
    const pollData = await getPoll(params.id)
    const poll = { ...pollData }
    poll.closed = isPollClosed(poll.createdAt.seconds * 1000, poll.durationMinutes, poll.closedAt)
    if (poll.pollType === 'word_cloud' || poll.pollType === 'rating') {
      poll.options = []
    } else if (poll.pollType === 'ranking') {
      poll.options = await getRankingOptions(params.id)
    } else {
      const optionsData = await getOptions(params.id)
      poll.options = optionsData
    }
    saveLastPoll({ id: poll.id, title: poll.title, createdAt: poll.createdAt, durationMinutes: poll.durationMinutes })
    return poll
  } catch (error) {
    throw error instanceof CError ? error : CError.fromCode(ERROR_CODES.INVALID_DATA, error.message)
  }
}

const quizSessionLoader = async ({ params }) => {
  try {
    const session = await getQuizSession(params.sessionId)
    const questions = await Promise.all(
      session.poll_ids.map(async (pollId) => {
        const poll = await getPoll(pollId)
        let options = []
        try { options = await getOptions(pollId) } catch (_) {}
        return { ...poll, options }
      })
    )
    const stats = await getQuizSessionStats(session.poll_ids).catch(() => ({ completions: 0, userVotes: {} }))
    saveLastPoll({ id: session.id, title: session.title, createdAt: session.createdAt, durationMinutes: session.durationMinutes, isQuizSession: true })
    return { ...session, questions, stats }
  } catch (error) {
    throw error instanceof CError ? error : CError.fromCode(ERROR_CODES.INVALID_DATA, error.message)
  }
}

const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to={detectTarget()} replace />,
    errorElement: <Error />
  },
  {
    path: '/present/:id',
    element: <PresentLayout />,
    errorElement: <Error />,
    children: [
      {
        path: '',
        element: <PresentPoll />,
        hydrateFallbackElement: (
          <Box sx={{ display: 'flex', flex: 1, justifyContent: 'center', alignItems: 'center', minHeight: '100dvh' }}>
            <QuickPollLogo size='lg' loading />
          </Box>
        ),
        loader: pollLoader
      }
    ]
  },
  {
    path: '/present-quiz/:sessionId',
    element: <PresentLayout />,
    errorElement: <Error />,
    children: [
      {
        path: '',
        element: <PresentQuizSession />,
        hydrateFallbackElement: (
          <Box sx={{ display: 'flex', flex: 1, justifyContent: 'center', alignItems: 'center', minHeight: '100dvh' }}>
            <QuickPollLogo size='lg' loading />
          </Box>
        ),
        loader: quizSessionLoader
      }
    ]
  },
  {
    path: '/embed/:id',
    element: <EmbedLayout />,
    errorElement: <Error />,
    children: [
      {
        path: '',
        element: <EmbedPoll />,
        hydrateFallbackElement: (
          <Box sx={{ display: 'flex', flex: 1, justifyContent: 'center', alignItems: 'center', minHeight: '100dvh' }}>
            <QuickPollLogo size='lg' loading />
          </Box>
        ),
        loader: pollLoader
      }
    ]
  },
  {
    path: '/:lang',
    element: <InitAuth />,
    loader: ({ params }) => {
      if (SUPPORTED_LANGS.includes(params.lang)) i18n.changeLanguage(params.lang)
      return null
    },
    children: [
      { path: '', element: <Home /> },
      { path: 'create', element: <CreatePoll /> },
      { path: 'terms', element: <Terms /> },
      { path: 'privacy', element: <Privacy /> },
      {
        path: 'poll/:id',
        element: <PollWrapper />,
        hydrateFallbackElement: <PollLoader />,
        shouldRevalidate: ({ currentParams, nextParams }) => currentParams.id !== nextParams.id,
        loader: pollLoader
      },
      {
        path: 'quiz/:sessionId',
        element: <QuizSession />,
        hydrateFallbackElement: <PollLoader />,
        loader: quizSessionLoader
      }
    ],
    errorElement: <Error />
  }
])
router.subscribe(({ location }) => {
  if (location.pathname === '/') return
  const url = (location.pathname.replace(/^\/(?:en|es)/, '') || '/') + location.search
  track('pageview', { url })
})

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <RouterProvider router={router} />
    </ErrorBoundary>
  </React.StrictMode>
)
