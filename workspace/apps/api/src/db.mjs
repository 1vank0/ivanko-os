import { execFileSync } from 'node:child_process';
import { randomUUID, createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';

const rootDir = resolve(new URL('../../../', import.meta.url).pathname);
export const dbPath = process.env.IVANKO_DB_PATH || join(rootDir, 'data/ivanko-os.sqlite');
let migrationChecked = false;

export function id(prefix) {
  return `${prefix}_${randomUUID()}`;
}

export function hash(value) {
  return createHash('sha256').update(String(value)).digest('hex');
}

export async function ensureDatabase() {
  if (migrationChecked) return;
  migrationChecked = true;
  if (existsSync(dbPath)) {
    execFileSync('bash', [join(rootDir, 'scripts/init-dev-db.sh')], {
      env: { ...process.env, IVANKO_DB_PATH: dbPath },
      stdio: 'ignore',
    });
    return;
  }
  execFileSync('bash', [join(rootDir, 'scripts/init-dev-db.sh')], {
    env: { ...process.env, IVANKO_DB_PATH: dbPath },
    stdio: 'ignore',
  });
}

async function sqlite(args, input = '') {
  await ensureDatabase();
  return execFileSync('sqlite3', [dbPath, ...args], {
    input,
    maxBuffer: 10 * 1024 * 1024,
    encoding: 'utf8',
  });
}

function sqlString(value) {
  if (value === null || value === undefined) return 'NULL';
  return `'${String(value).replaceAll("'", "''")}'`;
}

export function json(value) {
  return JSON.stringify(value ?? null);
}

export async function run(sql) {
  await sqlite(['-batch'], `PRAGMA foreign_keys = ON;\n${sql}`);
}

export async function all(sql) {
  const stdout = await sqlite(['-json'], sql);
  return stdout.trim() ? JSON.parse(stdout) : [];
}

export async function get(sql) {
  const rows = await all(sql);
  return rows[0] || null;
}

export async function insert(table, record) {
  const keys = Object.keys(record);
  const values = keys.map((key) => sqlString(record[key]));
  await run(`INSERT INTO ${table} (${keys.join(', ')}) VALUES (${values.join(', ')});`);
  return record;
}

export async function update(table, idValue, patch) {
  const sets = Object.entries(patch).map(([key, value]) => `${key} = ${sqlString(value)}`);
  sets.push(`updated_at = datetime('now')`);
  await run(`UPDATE ${table} SET ${sets.join(', ')} WHERE id = ${sqlString(idValue)};`);
  return get(`SELECT * FROM ${table} WHERE id = ${sqlString(idValue)};`);
}

export { sqlString };
