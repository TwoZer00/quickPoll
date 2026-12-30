export const POLL_DURATION_MINUTES = 30
export const POLL_DURATION_SECONDS = POLL_DURATION_MINUTES * 60

export const POLL_DURATION_OPTIONS = [15, 30, 60, 360, 1440]

export const ERROR_CODES = {
  INVALID_DATA: 17,
  POLL_NOT_FOUND: 15,
  POLL_CLOSED: 16
}

export const REQUEST_STATE = {
  none: 'none',
  pending: 'pending',
  success: 'success',
  error: 'error'
}

export const HOUR_OPTIONS = [8, 12, 18, 23]
export const POLL_VIEW_OPTIONS = ['vote', 'bars', 'pie']
export const QUIZ_SESSION_ALLOWED_DURATIONS = [15, 30, 60, 360, 1440]
export const SUPPORTED_LANGS = ['en', 'es']
export const DELETE_DELAY_OPTIONS = [0, 1, 6, 12, 24]
export const RANKING_MEDAL_COLORS = ['#f59e0b', '#94a3b8', '#b45309']

const ERRORS = {
  15: 'poll not found',
  16: 'poll closed',
  17: 'failed to load poll',
  'permission-denied': 'you don\'t have permission to do that',
  unavailable: 'service is temporarily unavailable, please try again',
  'not-found': 'the requested resource was not found',
  unauthenticated: 'authentication failed, please refresh the page'
}

export default ERRORS
