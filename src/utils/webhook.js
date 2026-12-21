const PRIVATE_RANGES = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/

/**
 * Validates a webhook URL: must be HTTPS and not point to a private/local range.
 * @param {string} url
 * @returns {boolean}
 */
function isValidWebhookUrl (url) {
  try {
    const { hostname, protocol } = new URL(url)
    if (protocol !== 'https:') return false
    return !PRIVATE_RANGES.test(hostname)
  } catch {
    return false
  }
}

export { isValidWebhookUrl }
