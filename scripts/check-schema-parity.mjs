import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const schemaPath = join(root, 'database', 'schema.sql')
const supaMigrations = join(root, 'supabase', 'migrations')

const schema = readFileSync(schemaPath, 'utf8')
const problems = []

if (!schema.includes('CREATE TABLE clothes')) problems.push('clothes table missing')
const clothes = (schema.match(/CREATE TABLE clothes\s*\(([\s\S]*?)\);/) || [])[1] || ''
if (!/\bowner_id\b/.test(clothes)) problems.push('clothes.owner_id missing')
if (/\buser_id\s+UUID/.test(clothes)) problems.push('clothes.user_id present; expected owner_id')
if (
  !existsSync(supaMigrations) ||
  readdirSync(supaMigrations).filter(f => f.endsWith('.sql')).length === 0
)
  problems.push('supabase/migrations empty')
if (
  existsSync(join(root, 'database', 'migrations')) &&
  readdirSync(join(root, 'database', 'migrations')).length === 0
)
  problems.push('database/migrations present but empty')

if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log('schema parity ok')
