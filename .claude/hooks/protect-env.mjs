// Stops Claude Code from editing .env, which holds the user's own keys.
// It sees the text of a shell command, not what the command goes on to do, so a script could still get past it.
import { readFileSync } from 'node:fs'
import path from 'node:path'

const isEnv = (file) => path.win32.basename(file).toLowerCase() === '.env'

// .env as a whole file name, with or without a folder, and not .env.example or process.env.
const ENV = String.raw`(?:[^\s'"|;&<>]*[\\/])?\.env(?![\w.-])`
const WRITES = [
  new RegExp(String.raw`>\|?\s*(?:"[^"]*|'[^']*)?${ENV}`, 'i'),
  new RegExp(
    String.raw`(?:^|[\s(/\\])(?:tee|cp|mv|rm|ln|touch|truncate|dd|unlink|shred|copy|move|del|erase|ren|rename|` +
      String.raw`copy-item|move-item|remove-item|rename-item|new-item|set-content|add-content|clear-content|out-file|` +
      String.raw`(?:sed|perl)\s(?:.*\s)?-\w*i\S*)\s(?:.*[\s'"=:])?['"]?${ENV}`,
    'i',
  ),
]

/** Looks at each part of a command by itself, so reading .env next to an unrelated write is fine. */
const writesEnv = (command) =>
  command.split(/&&|\|\||[;\n]|(?<!>)\|/).some((part) => WRITES.some((write) => write.test(part)))

const { file_path, notebook_path, command } = JSON.parse(readFileSync(0, 'utf8')).tool_input
if (isEnv(file_path ?? notebook_path ?? '') || writesEnv(command ?? '')) {
  console.error(
    ".env holds the user's own keys, so it can't be edited here. Tell the user what to change in it instead.",
  )
  process.exit(2)
}
