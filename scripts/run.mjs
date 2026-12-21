// Runs commands and reports how each one went. Shared by test.mjs and check.mjs.
import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const bin = (...parts) => path.join(root, 'node_modules', ...parts)

/** Runs a command, then prints its output in one piece, so commands can run side by side. */
export async function run(name, command, args, { cwd = root, env = {} } = {}) {
  const { ok, output } = await new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, FORCE_COLOR: '1', ...env },
    })
    let output = ''
    child.stdout.on('data', (data) => (output += data))
    child.stderr.on('data', (data) => (output += data))
    child.on('error', (error) => resolve({ ok: false, output: String(error) }))
    child.on('close', (code) => resolve({ ok: code === 0, output }))
  })
  console.log(`\n--- ${name}: ${ok ? 'passed' : 'FAILED'} ---\n${output.trim()}`)
  return { name, ok }
}

/** Prints which ones failed, if any, and ends the program. */
export function finish(results, success) {
  const failed = results.filter((result) => !result.ok).map((result) => result.name)
  console.log(failed.length ? `\nFailed: ${failed.join(', ')}` : `\n${success}`)
  process.exit(failed.length ? 1 : 0)
}
