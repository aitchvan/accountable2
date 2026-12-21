// Runs every check, then every test, and fails if any of them fails.
// With --quick, it leaves out the end-to-end tests.
import { spawnSync } from 'node:child_process'
import { bin, finish, root, run } from './run.mjs'

const node = process.execPath
const quick = process.argv.includes('--quick')

if (spawnSync('gitleaks', ['version']).error) {
  console.error(
    '\nThe checks need gitleaks, which looks for secrets. Install it, open a new terminal, then try again.\n' +
      '  Windows: winget install -e --id Gitleaks.Gitleaks\n' +
      '  Mac: brew install gitleaks\n' +
      '  Linux: https://github.com/gitleaks/gitleaks#installing\n',
  )
  process.exit(1)
}

const gitleaks = ['--no-banner', '--redact', '--verbose']
const results = await Promise.all([
  run('Prettier', node, [bin('prettier', 'bin', 'prettier.cjs'), '--check', '.']),
  run('ESLint', node, [bin('eslint', 'bin', 'eslint.js'), '.', '--max-warnings=0']),
  run('ruff format', 'uv', ['run', 'ruff', 'format', '--check']),
  run('ruff check', 'uv', ['run', 'ruff', 'check']),
  run('ty', 'uv', ['run', 'ty', 'check']),
  // Every commit on every branch, then the files as they are now, which may not be committed yet.
  run('gitleaks, history', 'gitleaks', ['git', ...gitleaks]),
  run('gitleaks, files', 'gitleaks', ['dir', '.', ...gitleaks, '--config', 'scripts/gitleaks-files.toml']),
])
const tests = spawnSync(node, ['scripts/test.mjs', ...(quick ? ['--quick'] : [])], { cwd: root, stdio: 'inherit' })
results.push({ name: 'Tests', ok: tests.status === 0 })
finish(results, quick ? 'All quick checks passed.' : 'All checks passed.')
