import { test as base, expect, type Page } from '@playwright/test'
import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { root } from './build'
import { TEST_EMAIL, TEST_PASSWORD, TEST_TOKEN, testSettings } from './testAccount'

const windows = process.platform === 'win32'
const python = path.join(root, '.venv', ...(windows ? ['Scripts', 'python.exe'] : ['bin', 'python']))
const vite = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js')

const LAST_PORT = 30_000

function isFree(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = createServer()
    server.once('error', () => resolve(false))
    server.listen(port, '127.0.0.1', () => server.close(() => resolve(true)))
  })
}

/**
 * Two ports that no other worker will choose. Ports the system hands out by itself aren't used, because
 * it can give the same one to a browser's connection before the server has started.
 */
async function freePorts(firstPort: number, worker: number): Promise<[number, number]> {
  for (let first = firstPort + worker * 2; first < LAST_PORT; first += 100) {
    if ((await isFree(first)) && (await isFree(first + 1))) return [first, first + 1]
  }
  throw new Error('No free ports for the end-to-end tests')
}

async function ready(url: string, child: ChildProcess) {
  const deadline = Date.now() + 30_000
  while (Date.now() < deadline && child.exitCode === null) {
    try {
      if ((await fetch(url)).ok) return
    } catch {
      // Not up yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 50))
  }
  throw new Error(`${url} didn't start`)
}

async function stop(child: ChildProcess) {
  if (child.exitCode !== null) return
  const gone = new Promise((resolve) => child.once('exit', resolve))
  if (windows) spawnSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' })
  else child.kill()
  await gone
}

/** The whole app on ports of its own, with a temporary database. */
export class Server {
  private folder = mkdtempSync(path.join(tmpdir(), 'accountable-e2e-'))
  private backend?: ChildProcess
  private frontend?: ChildProcess
  private env: NodeJS.ProcessEnv = {}
  private apiPort = 0
  url = ''

  async start(firstPort: number, worker: number) {
    const [apiPort, webPort] = await freePorts(firstPort, worker)
    this.apiPort = apiPort
    this.env = testSettings({
      ...process.env,
      DATABASE_URL: `sqlite:///${path.join(this.folder, 'test.db').replaceAll('\\', '/')}`,
      ACCOUNTABLE_API_PORT: String(this.apiPort),
      ACCOUNTABLE_WEB_PORT: String(webPort),
    })
    this.url = `http://127.0.0.1:${webPort}`
    // Vite allows one preview of a project unless told that more are meant. Each worker has its own.
    this.frontend = spawn(
      process.execPath,
      [vite, 'preview', '--mode', 'development', '--bypass-lock', '--logLevel', 'warn'],
      {
        cwd: path.join(root, 'frontend'),
        env: this.env,
        stdio: ['ignore', 'ignore', 'inherit'],
      },
    )
    await Promise.all([this.startBackend(), ready(this.url, this.frontend)])
  }

  async startBackend() {
    this.backend = spawn(python, ['-m', 'backend.main'], {
      cwd: root,
      env: this.env,
      stdio: ['ignore', 'ignore', 'inherit'],
    })
    await ready(`http://127.0.0.1:${this.apiPort}/api/health`, this.backend)
  }

  async restartBackend() {
    await this.stopBackend()
    await this.startBackend()
  }

  stopBackend = () => stop(this.backend!)

  /** Runs `npm run seed`, or `npm run seed:empty`, against this server's database. */
  seed(kind: 'sample' | 'empty' = 'sample') {
    const result = spawnSync(python, ['-m', 'backend.seed', ...(kind === 'empty' ? ['--empty'] : [])], {
      cwd: root,
      env: this.env,
      encoding: 'utf8',
    })
    if (result.status !== 0) throw new Error(result.stderr)
  }

  /** Replaces everything with 500 of each kind of record. */
  fill() {
    const env = { ...this.env, PYTHONPATH: root }
    const result = spawnSync(python, [path.join(root, 'e2e', 'fill.py')], { cwd: root, env, encoding: 'utf8' })
    if (result.status !== 0) throw new Error(result.stderr)
  }

  async api<T = { id: number }>(method: string, url: string, body?: unknown): Promise<T> {
    const response = await fetch(`http://127.0.0.1:${this.apiPort}/api${url}`, {
      method,
      headers: { 'content-type': 'application/json', authorization: `Bearer ${TEST_TOKEN}` },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (!response.ok) throw new Error(`${method} ${url}: ${response.status} ${await response.text()}`)
    return response.status === 204 ? (undefined as T) : response.json()
  }

  async close() {
    await Promise.all([this.backend, this.frontend].map((child) => child && stop(child)))
    rmSync(this.folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
  }
}

/** Signs in as the test account through the sign-in screen itself, so every test starts signed in. */
export async function signInAsTestAccount(page: Page) {
  await page.goto('/')
  await page.getByLabel('Email').fill(TEST_EMAIL)
  await page.getByLabel('Password').fill(TEST_PASSWORD)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page.getByLabel('Password')).toHaveCount(0)
}

type Fixtures = {
  /** Console errors a test causes on purpose, such as a failed save. */
  allowedErrors: RegExp[]
  /** Whether a test starts signed in. The sign-in tests turn it off. */
  signedIn: boolean
  watch: void
}

export const test = base.extend<Fixtures, { firstPort: number; server: Server }>({
  signedIn: [true, { option: true }],
  page: async ({ page, signedIn }, use) => {
    if (signedIn) await signInAsTestAccount(page)
    await use(page)
  },
  firstPort: [21_000, { option: true, scope: 'worker' }],
  server: [
    async ({ firstPort }, use, { parallelIndex }) => {
      const server = new Server()
      try {
        await server.start(firstPort, parallelIndex)
        await use(server)
      } finally {
        await server.close()
      }
    },
    { scope: 'worker', timeout: 60_000 },
  ],
  baseURL: async ({ server }, use) => use(server.url),
  allowedErrors: [[], { option: true }],
  // Fails the test on any console error, and on any request to another address.
  watch: [
    async ({ page, server, allowedErrors }, use) => {
      const problems: string[] = []
      page.on('console', (message) => {
        if (message.type() === 'error') problems.push(`${message.text()} ${message.location().url}`)
      })
      page.on('pageerror', (error) => problems.push(String(error)))
      page.on('request', (request) => {
        if (/^(https?|wss?):/.test(request.url()) && !request.url().startsWith(server.url)) {
          problems.push(`Request to another address: ${request.url()}`)
        }
      })
      await use()
      expect(problems.filter((problem) => !allowedErrors.some((allowed) => allowed.test(problem)))).toEqual([])
    },
    { auto: true },
  ],
})

export { expect }
