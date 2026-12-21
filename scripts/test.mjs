// Runs every test. The fast kinds run together, then the browser tests, then the speed check on its own.
import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const node = process.execPath
const bin = (...parts) => path.join(root, 'node_modules', ...parts)
const playwright = [bin('@playwright', 'test', 'cli.js'), 'test']

function run(name, command, args, cwd = root) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, FORCE_COLOR: '1' } })
    let output = ''
    child.stdout.on('data', (data) => (output += data))
    child.stderr.on('data', (data) => (output += data))
    child.on('error', (error) => resolve({ name, ok: false, output: String(error) }))
    child.on('close', (code) => resolve({ name, ok: code === 0, output }))
  }).then((result) => {
    console.log(`\n--- ${name}: ${result.ok ? 'passed' : 'FAILED'} ---\n${result.output.trim()}`)
    return result
  })
}

const results = await Promise.all([
  run('Backend', 'uv', ['run', 'pytest']),
  run('Frontend', node, [bin('vitest', 'vitest.mjs'), 'run'], path.join(root, 'frontend')),
  run('Types', node, [bin('typescript', 'bin', 'tsc'), '--noEmit'], path.join(root, 'frontend')),
])
results.push(await run('End to end', node, [...playwright, '--project=app']))
results.push(await run('Speed', node, [...playwright, '--project=speed']))

const failed = results.filter((result) => !result.ok).map((result) => result.name)
console.log(failed.length ? `\nFailed: ${failed.join(', ')}` : '\nAll tests passed.')
process.exit(failed.length ? 1 : 0)
