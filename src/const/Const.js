export const POLL_DURATION_MINUTES = 30
export const POLL_DURATION_SECONDS = POLL_DURATION_MINUTES * 60

export const POLL_DURATION_OPTIONS = [15, 30, 60]

export const ERROR_CODES = {
  INVALID_DATA: 17,
  POLL_NOT_FOUND: 15,
  POLL_CLOSED: 16
}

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
