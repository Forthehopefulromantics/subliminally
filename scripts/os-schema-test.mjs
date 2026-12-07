#!/usr/bin/env node
/* os-schema-test.mjs — runs the Becoming Her OS migration on a real Postgres (pglite, WASM)
   with Supabase's auth schema stubbed, and checks the guarantees the app leans on:
   atomic one-time seeding with the real seed payload, row-level-security isolation between
   two people, the content-free audit trigger, constraints, cascade, and erase.

     npm i --no-save @electric-sql/pglite     (dev only; not a dependency of the site)
     node scripts/os-schema-test.mjs                                                      */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { buildSeed } from '../lib/os-seed.js';

const db = new PGlite();
let n = 0;
const t = async (name, fn) => { try { await fn(); n++; process.stdout.write('.'); } catch (e) { console.error(`\nFAIL ${name}\n  ${String(e.message).split('\n')[0]}`); process.exitCode = 1; } };
const A = '11111111-1111-1111-1111-111111111111', B = '22222222-2222-2222-2222-222222222222';
const as = async (uid) => { await db.exec(`reset role; select set_config('test.uid', '${uid || ''}', false);`); if (uid) await db.exec('set role authenticated'); };
const one = async (sql, p) => (await db.query(sql, p)).rows;
const rejects = async (sql, p, re) => { await assert.rejects(() => db.query(sql, p), re || /./); };

await db.exec(`
  create schema auth; create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
  create role authenticated nologin; grant usage on schema public, auth to authenticated;
  alter default privileges in schema public grant all on tables to authenticated;
  alter default privileges in schema public grant all on sequences to authenticated;
  insert into auth.users values ('${A}'), ('${B}');`);
const migration = fs.readFileSync(new URL('../supabase/migrations/20261101_becoming_her_os.sql', import.meta.url), 'utf8').replace('create extension if not exists pgcrypto;', '');
await db.exec(migration);
await db.exec(migration);                                   // safe to run twice
await db.exec('grant all on all tables in schema public to authenticated; grant all on all sequences in schema public to authenticated;');

const payload = JSON.parse(JSON.stringify(buildSeed({ timezone: 'America/Chicago' })));

await t('migration runs twice without error and creates 23 tables', async () => { assert.equal((await one(`select count(*)::int c from pg_tables where schemaname='public' and tablename like 'os\\_%'`))[0].c, 23); });
await t('every table has RLS on', async () => { assert.deepEqual(await one(`select tablename from pg_tables where schemaname='public' and tablename like 'os\\_%' and not rowsecurity`), []); });
await t('os_seed seeds the real payload atomically, once', async () => {
  await as(A); assert.equal((await one('select os_seed($1::jsonb) r', [JSON.stringify(payload)]))[0].r, true);
  const c = async (tb) => (await one(`select count(*)::int c from ${tb}`))[0].c;
  assert.deepEqual([await c('os_cycles'), await c('os_goals'), await c('os_tactics'), await c('os_milestones'), await c('os_settings')], [1, 10, payload.os_tactics.length, payload.os_milestones.length, 1]);
  assert.equal(await c('os_routine_items'), payload.os_routine_items.length);
  assert.equal((await one('select os_seed($1::jsonb) r', [JSON.stringify(payload)]))[0].r, false);   // second call is a no-op
  assert.equal(await c('os_goals'), 10);
});
await t('seed set ownership to the caller and linked goals to the cycle', async () => {
  const r = await one(`select count(*)::int c from os_goals g join os_cycles c on c.id = g.cycle_id where g.user_id = '${A}' and c.user_id = '${A}'`); assert.equal(r[0].c, 10);
  const s = (await one('select data from os_settings'))[0].data; assert.equal(s.timezone, 'America/Chicago'); assert.equal(s.weekly_execution_goal, 85);
});
await t('a seed payload cannot plant rows for someone else', async () => {
  await as(B); const evil = JSON.parse(JSON.stringify(payload)); evil.os_settings[0].user_id = A; evil.os_cycles[0].user_id = A;
  await db.query('select os_seed($1::jsonb)', [JSON.stringify({ ...evil, os_settings: [{ ...evil.os_settings[0], id: '33333333-3333-3333-3333-333333333333' }], os_cycles: [], os_goals: [], os_tactics: [], os_milestones: [], os_routine_items: [], os_workout_templates: [] })]);
  assert.equal((await one(`select user_id::text u from os_settings`))[0].u, B);      // forced to the caller, whatever the payload said
});
await t('RLS: B cannot see A\'s rows, nor write as A', async () => {
  await as(B); assert.equal((await one('select count(*)::int c from os_goals'))[0].c, 0);
  await rejects(`insert into os_tasks (user_id, title) values ('${A}', 'sneaky')`, [], /row-level security/);
  await as(A); assert.equal((await one('select count(*)::int c from os_goals'))[0].c, 10);
});
await t('RLS: B cannot update or delete A\'s rows', async () => {
  await as(B); await db.query(`update os_goals set title = 'hacked'`); await db.query('delete from os_goals');
  await as(A); assert.equal((await one(`select count(*)::int c from os_goals where title = 'hacked'`))[0].c, 0); assert.equal((await one('select count(*)::int c from os_goals'))[0].c, 10);
});
await t('anonymous (no uid) sees and writes nothing', async () => { await as(''); await db.exec('set role authenticated'); assert.equal((await one('select count(*)::int c from os_goals'))[0].c, 0); await rejects(`insert into os_tasks (title) values ('x')`, [], /null value|row-level/); });
await t('user_id defaults to the caller; updated_at moves on update', async () => {
  await as(A); const r = (await one(`insert into os_tasks (title) values ('Call the utility') returning id, user_id::text u, updated_at`))[0]; assert.equal(r.u, A);
  await new Promise((x) => setTimeout(x, 15)); const u = (await one(`update os_tasks set title = 'Call the utility again' where id = '${r.id}' returning updated_at`))[0]; assert.ok(new Date(u.updated_at) > new Date(r.updated_at));
});
await t('audit log records what changed but never the content, and only its owner can read it', async () => {
  await as(A); const rows = await one(`select table_name, op from os_audit_log where table_name = 'os_tasks' order by id`); assert.deepEqual(rows.map((r) => r.op), ['INSERT', 'UPDATE']);
  assert.deepEqual(Object.keys((await one('select * from os_audit_log limit 1'))[0]).sort(), ['at', 'id', 'op', 'row_id', 'table_name', 'user_id']);
  await rejects(`insert into os_audit_log (user_id, table_name, op) values ('${A}', 'x', 'y')`, [], /permission|row-level/);
  await db.query(`delete from os_audit_log`);   // RLS has no delete policy: nothing may be removed
  assert.ok((await one('select count(*)::int c from os_audit_log'))[0].c > 0);
  await as(B); assert.equal((await one('select count(*)::int c from os_audit_log where table_name = $1', ['os_tasks']))[0].c, 0);
});
await t('constraints: bad enums rejected, one day log per date, dedupe hash unique, NULL hashes allowed', async () => {
  await as(A);
  await rejects(`insert into os_tasks (title, status) values ('x','weird')`); await rejects(`insert into os_deals (stream, title, stage) values ('solar','x','wrong')`); await rejects(`insert into os_captures (kind, body) values ('nope','x')`);
  await db.query(`insert into os_day_logs (log_date, mode) values ('2027-01-05','standard')`); await rejects(`insert into os_day_logs (log_date) values ('2027-01-05')`, [], /duplicate|unique/);
  await db.query(`insert into os_transactions (txn_date, amount, description, dedupe_hash) values ('2027-01-05', -4.5, 'COFFEE', 'h|1')`); await rejects(`insert into os_transactions (txn_date, amount, description, dedupe_hash) values ('2027-01-05', -4.5, 'COFFEE', 'h|1')`, [], /duplicate|unique/);
  await db.query(`insert into os_transactions (txn_date, amount, description) values ('2027-01-06', -1, 'a')`); await db.query(`insert into os_transactions (txn_date, amount, description) values ('2027-01-06', -1, 'a')`);
  await db.query(`insert into os_routine_checks (log_date, item_id, item_title) values ('2027-01-05', gen_random_uuid(), 'Basic hygiene')`);   // item_id is not a FK: history survives deleting a routine item
});
await t('deleting a routine item or workout template keeps history; deleting a cycle cascades its plan', async () => {
  await as(A); const item = (await one('select id from os_routine_items limit 1'))[0].id;
  await db.query(`insert into os_routine_checks (log_date, item_id, item_title) values ('2027-01-07', $1, 'kept')`, [item]); await db.query('delete from os_routine_items where id = $1', [item]);
  assert.equal((await one(`select count(*)::int c from os_routine_checks where item_title = 'kept'`))[0].c, 1);
  const before = (await one('select count(*)::int c from os_goals'))[0].c; await db.query('delete from os_cycles'); assert.equal((await one('select count(*)::int c from os_goals'))[0].c, 0); assert.equal(before, 10);
});
await t('os_erase_my_data wipes the caller only', async () => {
  await as(A); await db.query('select os_seed($1::jsonb)', [JSON.stringify(payload)]).catch(() => {});   // settings already exist -> no-op
  await db.query('select os_erase_my_data()');
  for (const tb of ['os_settings', 'os_tasks', 'os_day_logs', 'os_transactions', 'os_routine_checks', 'os_audit_log']) assert.equal((await one(`select count(*)::int c from ${tb}`))[0].c, 0, tb);
  await as(B); assert.equal((await one('select count(*)::int c from os_settings'))[0].c, 1);
  await as(A); assert.equal((await one('select os_seed($1::jsonb) r', [JSON.stringify(buildSeed())]))[0].r, true);   // and she can start fresh
});
await t('os_seed and os_erase_my_data refuse anonymous callers', async () => { await as(''); await db.exec('set role authenticated'); await rejects(`select os_seed('{}'::jsonb)`, [], /not signed in/); await rejects('select os_erase_my_data()', [], /not signed in/); });
await t('account deletion cascades every row', async () => { await as(''); await db.exec(`delete from auth.users where id = '${A}'`); assert.equal((await one(`select count(*)::int c from os_goals where user_id = '${A}'`))[0].c, 0); assert.equal((await one(`select count(*)::int c from os_cycles where user_id = '${A}'`))[0].c, 0); });

console.log(`\nos-schema: ${n} checks passed`);
