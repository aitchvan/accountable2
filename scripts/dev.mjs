// Starts Accountable: checks what's needed, installs missing packages, then runs both servers.
// Uses only what comes with Node.js, because nothing else is installed the first time.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, statSync } from 'node:fs'
import { createServer } from 'node:net'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { missingSettings, settingsMessage } from './settings.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const windows = process.platform === 'win32'
const apiPort = Number(process.env.ACCOUNTABLE_API_PORT || 8000)
const webPort = Number(process.env.ACCOUNTABLE_WEB_PORT || 5173)
const at = (...parts) => path.join(root, ...parts)

function fail(message) {
  console.error(`\n${message}\n`)
  process.exit(1)
}

function portIsFree(port) {
  return new Promise((resolve) => {
    const server = createServer()
    server.once('error', () => resolve(false))
    server.listen(port, '127.0.0.1', () => server.close(() => resolve(true)))
  })
}

function run(what, command, args) {
  console.log(`${what}...`)
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit' })
  if (result.status !== 0)
    fail(`${what} didn't work. Check the messages above and your internet connection, then try again.`)
}

const changed = (file) => (existsSync(file) ? statSync(file).mtimeMs : 0)

function installPackages() {
  const installed = changed(at('node_modules', '.package-lock.json'))
  if (!installed || installed < changed(at('package-lock.json'))) {
    // npm says where it lives, which avoids needing a shell to find it on Windows.
    const npm = process.env.npm_execpath
    if (!npm) fail('Start Accountable with "npm run dev".')
    run('Installing the frontend packages', process.execPath, [npm, 'install', '--no-audit', '--no-fund'])
  }
  const python = at('.venv', ...(windows ? ['Scripts', 'python.exe'] : ['bin', 'python']))
  if (!existsSync(python) || changed(at('.venv', 'pyvenv.cfg')) < changed(at('uv.lock'))) {
    run('Installing the backend packages', 'uv', ['sync'])
  }
  return python
}

async function waitFor(url, isRunning) {
  while (isRunning()) {
    try {
      if ((await fetch(url)).ok) return true
    } catch {
      // Not ready yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 150))
  }
  return false
}

if (Number(process.versions.node.split('.')[0]) < 24) {
  fail(
    `Accountable needs Node.js 24 or later, and this is ${process.versions.node}. Get it from https://nodejs.org, then try again.`,
  )
}
if (spawnSync('uv', ['--version']).error) {
  fail(
    'Accountable needs uv, which runs its Python code. Install it from https://docs.astral.sh/uv, open a new terminal, then try again.',
  )
}
for (const port of [apiPort, webPort]) {
  if (!(await portIsFree(port))) {
    fail(
      `Port ${port} is already in use. Accountable may be running in another window. Close whatever is using the port, then try again.`,
    )
  }
}

// The settings come from .env, which Node reads itself. They're never guessed or replaced with a local file.
if (existsSync(at('.env'))) process.loadEnvFile(at('.env'))
const missing = missingSettings(process.env)
if (missing.length) fail(settingsMessage(missing))

const python = installPackages()
const children = []
let stopping = false

function stop(code = 0) {
  if (stopping) return
  stopping = true
  for (const child of children) {
    if (child.exitCode !== null || child.signalCode !== null) continue
    // On Windows, stopping a process leaves the ones it started running, so stop the whole tree.
    if (windows) spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
    else child.kill('SIGTERM')
  }
  process.exit(code)
}

function start(name, command, args, cwd = root) {
  const child = spawn(command, args, { cwd, stdio: ['ignore', 'inherit', 'inherit'] })
  children.push(child)
  child.on('exit', () => {
    if (stopping) return
    console.error(`\nThe ${name} stopped, so Accountable is closing. Check the messages above.\n`)
    stop(1)
  })
}

for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP', 'SIGBREAK']) process.on(signal, () => stop())
process.on('exit', () => stop())

start('backend', python, ['-m', 'backend.main'])
start(
  'frontend',
  process.execPath,
  [at('node_modules', 'vite', 'bin', 'vite.js'), '--logLevel', 'warn'],
  at('frontend'),
)

const running = () => !stopping
if (
  (await waitFor(`http://127.0.0.1:${apiPort}/api/health`, running)) &&
  (await waitFor(`http://127.0.0.1:${webPort}/`, running))
) {
  console.log(
    `\nAccountable is running. Open http://127.0.0.1:${webPort} in Google Chrome.\nPress Ctrl+C to stop it.\n`,
  )
}
