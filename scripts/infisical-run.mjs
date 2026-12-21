import { spawn } from 'child_process'
import { config } from 'dotenv'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

config()

const {
  INFISICAL_CLIENT_ID,
  INFISICAL_CLIENT_SECRET,
  INFISICAL_PROJECT_ID,
  INFISICAL_DOMAIN,
  INFISICAL_ENV,
  INFISICAL_CLOUDFLARE_ACCESS_CLIENT_ID,
  INFISICAL_CLOUDFLARE_ACCESS_CLIENT_SECRET
} = process.env

const env = INFISICAL_ENV || 'dev'
const command = process.argv.slice(2)

const cfHeaders = {
  'CF-Access-Client-Id': INFISICAL_CLOUDFLARE_ACCESS_CLIENT_ID,
  'CF-Access-Client-Secret': INFISICAL_CLOUDFLARE_ACCESS_CLIENT_SECRET
}

// 1. Get access token
const loginRes = await fetch(`${INFISICAL_DOMAIN}/v1/auth/universal-auth/login`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', ...cfHeaders },
  body: JSON.stringify({ clientId: INFISICAL_CLIENT_ID, clientSecret: INFISICAL_CLIENT_SECRET })
})
if (!loginRes.ok) throw new Error(`Infisical login failed: ${loginRes.status} ${await loginRes.text()}`)
const { accessToken } = await loginRes.json()

// 2. Fetch secrets
const secretsRes = await fetch(
  `${INFISICAL_DOMAIN}/v3/secrets/raw?environment=${env}&workspaceId=${INFISICAL_PROJECT_ID}&secretPath=/&expandSecretReferences=true&include_imports=true`,
  { headers: { Authorization: `Bearer ${accessToken}`, ...cfHeaders } }
)
if (!secretsRes.ok) throw new Error(`Infisical secrets fetch failed: ${secretsRes.status} ${await secretsRes.text()}`)
const { secrets } = await secretsRes.json()
if (!Array.isArray(secrets)) throw new Error('Unexpected Infisical response shape')
if (process.env.DEBUG) console.log('Secrets count:', secrets.length)

// 3. Inject secrets and run command
const __dirname = dirname(fileURLToPath(import.meta.url))
const binDir = resolve(__dirname, '../node_modules/.bin')
const isWindows = process.platform === 'win32'
// On Windows, .cmd wrappers must be invoked via cmd.exe; on Unix the binary is directly executable
const bin = isWindows
  ? resolve(binDir, `${command[0]}.cmd`)
  : resolve(binDir, command[0])
const injected = Object.fromEntries(secrets.map(s => [s.secretKey, s.secretValue]))
const spawnArgs = isWindows ? ['/c', bin, ...command.slice(1)] : command.slice(1)
const spawnBin = isWindows ? 'cmd.exe' : bin
const child = spawn(spawnBin, spawnArgs, {
  stdio: 'inherit',
  env: { ...process.env, ...injected },
  shell: false
})
child.on('error', (err) => { console.error(`Failed to start ${command[0]}:`, err.message); process.exit(1) })
child.on('exit', (code) => process.exit(code ?? 0))
