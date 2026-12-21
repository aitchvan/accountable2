// Runs `npm run check:quick` when Claude Code finishes a turn, and sends any failure back for it to fix.
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { stripVTControlCharacters } from 'node:util'

// Claude Code shortens anything over 10,000 characters.
const MAX_LENGTH = 9_000

/** Leaves out the checks that passed, which would bury the ones that didn't. */
function failuresIn(output) {
  const sections = stripVTControlCharacters(output).split(/^(?=--- .+: (?:passed|FAILED) ---$)/m)
  const failed = sections.filter((section) => !/^--- .+: passed ---$/m.test(section.split('\n')[0]))
  return failed.join('\n').trim().slice(-MAX_LENGTH)
}

// This is already a second try, so let the turn end. Otherwise a failure that can't be fixed would loop forever.
if (JSON.parse(readFileSync(0, 'utf8')).stop_hook_active) process.exit(0)

const root = path.resolve(import.meta.dirname, '..', '..')
const check = spawnSync(process.execPath, ['scripts/check.mjs', '--quick'], { cwd: root, encoding: 'utf8' })
if (check.status !== 0) {
  const problem = check.error ? String(check.error) : failuresIn(`${check.stdout}\n${check.stderr}`)
  const reason = `npm run check:quick failed. Fix the cause, without weakening a rule or a test.\n\n${problem}`
  console.log(JSON.stringify({ decision: 'block', reason }))
}
