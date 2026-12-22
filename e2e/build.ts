import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { testSettings } from './testAccount'

export const root = path.resolve(import.meta.dirname, '..')

/** Builds the frontend once for every worker, with React's development warnings kept so tests can catch them. */
export default function build() {
  const vite = path.join(root, 'node_modules', 'vite', 'bin', 'vite.js')
  const result = spawnSync(process.execPath, [vite, 'build', '--mode', 'development', '--logLevel', 'warn'], {
    cwd: path.join(root, 'frontend'),
    env: testSettings({ ...process.env, NODE_ENV: 'development' }),
    encoding: 'utf8',
  })
  if (result.status !== 0) throw new Error(`The frontend didn't build:\n${result.stdout}${result.stderr}`)
}
