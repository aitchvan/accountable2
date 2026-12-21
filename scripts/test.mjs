// Runs every test. The fast kinds run together, then the browser tests, then the speed check on its own.
// With --quick, it leaves out the browser tests and the speed check, which uses the browser too.
import path from 'node:path'
import { bin, finish, root, run } from './run.mjs'

const node = process.execPath
const frontend = path.join(root, 'frontend')
const playwright = [bin('@playwright', 'test', 'cli.js'), 'test']
const quick = process.argv.includes('--quick')

const results = await Promise.all([
  run('Backend', 'uv', ['run', 'pytest', '--cov']),
  run('Frontend', node, [bin('vitest', 'vitest.mjs'), 'run', '--coverage'], frontend),
  // The frontend's own TypeScript. The one at the root is older, and only there for ESLint.
  run('Types', node, [path.join(frontend, 'node_modules', 'typescript', 'bin', 'tsc'), '--noEmit'], frontend),
])
if (!quick) {
  results.push(await run('End to end', node, [...playwright, '--project=app']))
  results.push(await run('Speed', node, [...playwright, '--project=speed']))
}
finish(results, quick ? 'All unit tests passed.' : 'All tests passed.')
