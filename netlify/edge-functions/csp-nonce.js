/**
 * csp-nonce.js — Netlify Edge Function
 *
 * Injects a cryptographically random nonce into every HTML response:
 * - Adds `nonce="<value>"` to all inline <script> and <style> tags
 * - Sets Content-Security-Policy header with the same nonce in script-src and style-src
 * - Removes 'unsafe-inline' from both directives
 *
 * Runs on /* but skips non-HTML responses (assets, API calls).
 */

const NONCE_PLACEHOLDER = '__CSP_NONCE__'

// Scripts that must remain in script-src (no nonce needed — external URLs)
const SCRIPT_SRC_EXTERNAL = [
  'https://umami.twz00.dev',
  'https://pagead2.googlesyndication.com',
  'https://ep1.adtrafficquality.google',
  'https://ep2.adtrafficquality.google'
].join(' ')

const STYLE_SRC_EXTERNAL = 'https://fonts.googleapis.com'

function buildCSP (nonce) {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' ${SCRIPT_SRC_EXTERNAL}`,
    // 'unsafe-inline' required for style-src: Google AdSense injects inline styles via
    // element.style which cannot be authorized with nonces (nonces only cover <style> tags).
    // Per CSP spec, 'unsafe-inline' is ignored when a nonce is present, so we omit the nonce here.
    `style-src 'self' 'unsafe-inline' ${STYLE_SRC_EXTERNAL}`,
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.twz00.dev wss://api.twz00.dev https://api.cloudinary.com https://res.cloudinary.com https://umami.twz00.dev https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net https://fonts.googleapis.com https://status.twz00.dev https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google",
    "img-src 'self' data: blob: https://res.cloudinary.com https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google",
    "font-src 'self' data: https://fonts.gstatic.com",
    'frame-src https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://ep2.adtrafficquality.google https://www.google.com',
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'"
  ].join('; ')
}

function buildEmbedCSP (nonce) {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' https://umami.twz00.dev https://pagead2.googlesyndication.com`,
    `style-src 'self' 'nonce-${nonce}' https://fonts.googleapis.com`,
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.twz00.dev wss://api.twz00.dev https://umami.twz00.dev",
    "img-src 'self' data: blob: https://res.cloudinary.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    'frame-ancestors *',
    "base-uri 'self'",
    "form-action 'self'"
  ].join('; ')
}

export default async function handler (request, context) {
  const url = new URL(request.url)
  const isEmbed = url.pathname.startsWith('/embed/')

  const response = await context.next()

  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('text/html')) return response

  // Generate a fresh nonce per request
  const nonceBytes = new Uint8Array(16)
  crypto.getRandomValues(nonceBytes)
  const nonce = btoa(String.fromCharCode(...nonceBytes))

  const html = await response.text()

  // Inject nonce into all inline <script> and <style> tags
  const patched = html
    .replace(/<script(?![^>]*\bsrc=)([^>]*)>/gi, `<script nonce="${nonce}"$1>`)
    .replace(/<style([^>]*)>/gi, `<style nonce="${nonce}"$1>`)
    .replace(new RegExp(NONCE_PLACEHOLDER, 'g'), nonce)

  const csp = isEmbed ? buildEmbedCSP(nonce) : buildCSP(nonce)

  const headers = new Headers(response.headers)
  headers.set('Content-Security-Policy', csp)

  return new Response(patched, {
    status: response.status,
    headers
  })
}

export const config = { path: '/*' }
