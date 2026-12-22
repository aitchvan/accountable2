// Runs every test. The fast kinds run together, then the backend's time limit, then the browser tests, then the speed check on its own.
// With --quick, it leaves out the browser tests and the speed check, which uses the browser too.
import path from 'node:path'
import { bin, finish, root, run } from './run.mjs'

const node = process.execPath
const frontend = path.join(root, 'frontend')

// A developer's settings must not reach the tests. They use their own databases and never Supabase (U1, testing).
for (const name of ['DATABASE_URL', 'SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY', 'ACCOUNTABLE_TEST_AUTH']) {
  delete process.env[name]
}
const playwright = [bin('@playwright', 'test', 'cli.js'), 'test']
const quick = process.argv.includes('--quick')

// Each run has a report folder of its own, or the second would replace the first.
const browserTests = (name, project) =>
  run(name, node, [...playwright, `--project=${project}`], {
    env: { PLAYWRIGHT_HTML_OUTPUT_DIR: path.join(root, 'playwright-report', project) },
  })

const results = await Promise.all([
  run('Backend', 'uv', ['run', 'pytest', '--cov']),
  run('Frontend', node, [bin('vitest', 'vitest.mjs'), 'run', '--coverage'], { cwd: frontend }),
  // The frontend's own TypeScript. The one at the root is older, and only there for ESLint.
  run('Types', node, [path.join(frontend, 'node_modules', 'typescript', 'bin', 'tsc'), '--noEmit'], { cwd: frontend }),
  run('Settings', node, ['--test', path.join(root, 'scripts', 'settings.test.mjs')]),
])
// Every backend test again, without coverage, which slows them too much to time. It runs alone, so nothing else slows
// them either, and any test that takes a second or more fails (backend/tests/conftest.py).
results.push(await run('Backend, one-second limit', 'uv', ['run', 'pytest']))
if (!quick) {
  results.push(await browserTests('End to end', 'app'))
  results.push(await browserTests('Speed', 'speed'))
}
finish(results, quick ? 'All unit tests passed.' : 'All tests passed.')
