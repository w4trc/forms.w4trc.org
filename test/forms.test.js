import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { stripRequest } from '../functions/_privacy.js';
import { network } from '../functions/_limit.js';
import { onRequest as limit } from '../functions/api/_middleware.js';
import * as comments from '../functions/api/comments.js';
import * as net from '../functions/api/2m-net/suggestions.js';
import * as picnic from '../functions/api/picnic/signups.js';
import * as fieldDay from '../functions/api/field-day/signups.js';
import * as party from '../functions/api/christmas-party/signups.js';
import * as w1aw from '../functions/api/w1aw/signups.js';
import * as foxHunt from '../functions/api/fox-hunt/reports.js';
import * as survey from '../functions/api/survey/responses.js';
import { FORM_SECTIONS } from '../public/survey-questions.js';
import * as silentKey from '../functions/api/submit.js';
import * as spotlight from '../functions/api/member-spotlight.js';
import { onRequestGet as netList } from '../functions/survey/admin/net-suggestions/list.js';
import { onRequest as gate } from '../functions/survey/admin/_middleware.js';

const SITE = 'https://forms.w4trc.org';
let sqlite, emails, env;

// Every event is still ahead on this day.
mock.timers.enable({ apis: ['Date'], now: new Date('2026-06-01T16:00:00Z') });

// Runs the real SQL against an in-memory copy of schema.sql.
function fakeD1() {
  const prepare = (sql) => {
    let args = [];
    const statement = {
      bind: (...values) => { args = values; return statement; },
      all: async () => ({ results: sqlite.prepare(sql).all(...args) }),
      run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...args).changes) } }),
    };
    return statement;
  };
  return { prepare, batch: async (list) => { const out = []; for (const s of list) out.push(await s.all()); return out; } };
}

beforeEach(() => {
  sqlite = new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  emails = [];
  env = { db: fakeD1(), RESEND_API_KEY: 'test', RESEND_API_URL: 'https://mail.test/' };
  globalThis.fetch = async (url, { body }) => {
    assert.equal(url, 'https://mail.test/');
    emails.push(JSON.parse(body));
    return Response.json({});
  };
});

function send(path, handler, body, { ip = '203.0.113.5', form = false, headers = {} } = {}) {
  const request = new Request(SITE + path, {
    method: 'POST',
    headers: { 'CF-Connecting-IP': ip, ...(form ? {} : { 'Content-Type': 'application/json' }), ...headers },
    body: form ? new URLSearchParams(body) : JSON.stringify(body),
  });
  return limit({ request, env, next: () => handler.onRequestPost({ request, env }) });
}
const count = (table) => sqlite.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;

const jsonForms = [
  ['/api/comments', comments, { message: 'Hi' }],
  ['/api/2m-net/suggestions', net, { name: 'Pat', suggested_datetime: 'Sat 8pm' }],
  ['/api/picnic/signups', picnic, { name: 'Pat', num_people: 2 }],
  ['/api/field-day/signups', fieldDay, { name: 'Pat', callsign: 'w4x', num_people: 2 }],
  ['/api/christmas-party/signups', party, { name: 'Pat', num_people: 2 }],
  ['/api/w1aw/signups', w1aw, { time_slot: '1pm', name: 'Pat', callsign: 'w4x', email: 'p@x.co' }],
  ['/api/fox-hunt/reports', foxHunt, { name: 'Pat', callsign: 'w4x', winner: 'A', participants: 'B', num_teams: 1 }],
  ['/api/survey/responses', survey, { answers: { age_range: '75+' } }],
];
const silent = { submitter_name: 'Pat', submitter_email: 'p@x.co', sk_name: 'Sam' };

test('Sentry reports keep no headers, cookies, query or user', () => {
  const event = stripRequest({ message: 'x', user: { ip_address: '1.2.3.4' }, request: { method: 'GET', url: `${SITE}/a?id=1`, headers: { 'cf-access-jwt-assertion': 't' }, cookies: { a: 'b' }, query_string: 'id=1' } });
  assert.deepEqual(event, { message: 'x', request: { method: 'GET', url: `${SITE}/a` } });
});

test('good submissions go through on every form', async () => {
  for (const [path, handler, body] of jsonForms) assert.equal((await send(path, handler, body)).status, 200, path);
  assert.equal((await send('/api/submit', silentKey, silent, { form: true })).status, 303);
});

test('the survey asks about nets, meetings and events separately and keeps older answers', async () => {
  const asked = FORM_SECTIONS.flatMap(s => s.questions).map(q => q.id);
  for (const id of ['net_times', 'meeting_times', 'event_times']) assert.ok(asked.includes(id), id);
  assert.ok(!asked.includes('best_times'));

  const answers = { net_times: ['Weekday evenings'], meeting_times: ['Weekday evenings', 'Saturday mornings'], event_times: ['Saturday afternoons'], best_times: ['Sunday evenings'] };
  assert.equal((await send('/api/survey/responses', survey, { answers })).status, 200);
  assert.deepEqual(JSON.parse(sqlite.prepare('SELECT answers FROM survey_responses').get().answers), answers);
});

test('the spam trap saves and sends nothing', async () => {
  for (const [path, handler, body] of jsonForms) assert.equal((await send(path, handler, { ...body, website: 'http://spam' })).status, 200, path);
  await send('/api/submit', silentKey, { ...silent, website: 'x' }, { form: true });
  assert.equal(emails.length, 0);
  for (const t of ['net_suggestions', 'picnic_signups', 'field_day_signups', 'christmas_party_signups', 'w1aw_signups', 'fox_hunt_reports', 'survey_responses']) assert.equal(count(t), 0, t);
});

test('malformed, blank and oversized submissions get a clear refusal', async () => {
  for (const [path, handler, body] of jsonForms) {
    assert.equal((await send(path, handler, null)).status, 400, path);
    if (path.includes('survey')) continue;
    const blank = Object.fromEntries(Object.keys(body).map(k => [k, k === 'time_slot' ? body[k] : ' ']));
    assert.equal((await send(path, handler, blank, { ip: '203.0.113.6' })).status, 400, `${path} blank`);
    const long = { ...body, [body.message ? 'message' : 'name']: 'x'.repeat(6000) };
    assert.equal((await send(path, handler, long, { ip: '203.0.113.7' })).status, 400, `${path} long`);
  }
  assert.equal((await send('/api/submit', silentKey, { x: 1 }, { form: true })).status, 400);
  assert.equal((await send('/api/comments', comments, { message: 'x' }, { headers: { 'Content-Length': '9999999' } })).status, 413);
});

test('line breaks count once toward a limit', async () => {
  const description = 'a\r\n'.repeat(2500).slice(0, -2);
  assert.equal((await send('/api/submit', silentKey, { ...silent, description }, { form: true })).status, 303);
});

test('a mistyped email does not lose a comment', async () => {
  assert.equal((await send('/api/comments', comments, { message: 'Hi', email: 'joe@gmail' })).status, 200);
  assert.equal(emails[0].reply_to, undefined);
  assert.deepEqual(emails[0].to, ['contact@w4trc.org']);
  assert.match(emails[0].text, /joe@gmail/);
});

test('one connection is limited, others and the survey are not', async () => {
  const [path, handler, body] = jsonForms[2];
  for (let i = 0; i < 20; i++) assert.equal((await send(path, handler, body)).status, 200);
  assert.equal((await send(path, handler, body)).status, 429);
  assert.equal((await send('/api/submit', silentKey, silent, { form: true })).status, 429);
  assert.equal((await send(path, handler, body, { ip: '203.0.113.9' })).status, 200);
  const [surveyPath, surveyHandler, answers] = jsonForms[7];
  for (let i = 0; i < 60; i++) assert.equal((await send(surveyPath, surveyHandler, answers)).status, 200);
  assert.equal((await send(surveyPath, surveyHandler, answers)).status, 429);
  assert.doesNotMatch(JSON.stringify(sqlite.prepare('SELECT * FROM submission_limits').all()), /203\.0/);
});

test('old counts are deleted, and a broken counter does not block forms', async () => {
  sqlite.exec("INSERT INTO submission_limits VALUES ('old', 1, 5)");
  const [path, handler, body] = jsonForms[2];
  await send(path, handler, body);
  assert.equal(count('submission_limits'), 1);
  sqlite.exec('DROP TABLE submission_limits');
  assert.equal((await send(path, handler, body)).status, 200);
});

test('an IPv6 home connection counts as one', () => {
  assert.equal(network('2600:1:2:3:aaaa::1'), network('2600:1:2:3:bbbb:c:d:e'));
  assert.equal(network('2600:1::5'), '2600:1:0:0');
  assert.notEqual(network('2600:1:2:4::1'), network('2600:1:2:3::1'));
});

test('a spotlight photo still saves', async () => {
  const form = new FormData();
  for (const [k, v] of Object.entries({ name: 'Pat', callsign: 'w4x', email: 'p@x.co', licensed: '1', story: 's', favorite: 'f' })) form.set(k, v);
  form.set('photo', new File(['img'], 'me.jpg', { type: 'image/jpeg' }));
  const keys = [];
  env.uploads = { put: async (key) => { keys.push(key); } };
  const request = new Request(`${SITE}/api/member-spotlight`, { method: 'POST', body: form });
  assert.equal((await limit({ request, env, next: () => spotlight.onRequestPost({ request, env }) })).status, 200);
  assert.equal(keys.length, 1);
  assert.equal(emails[0].attachments[0].filename, 'me.jpg');
});

test('2m net suggestions are for officers only', async () => {
  assert.equal(net.onRequestGet, undefined);
  const request = new Request(`${SITE}/survey/admin/net-suggestions/list`);
  assert.equal((await gate({ request, env, next: () => netList({ env }) })).status, 403);
  await send(...jsonForms[1]);
  assert.equal((await (await netList({ env })).json())[0].name, 'Pat');
});

test('sign-ups close and the list comes down when the event day ends in Kingsport', async () => {
  const [path, handler, body] = jsonForms[2];
  mock.timers.setTime(Date.parse('2026-08-14T03:59:00Z')); // 11:59 PM on August 13
  assert.equal((await send(path, handler, body)).status, 200);
  assert.equal((await handler.onRequestGet({ env })).status, 200);
  mock.timers.setTime(Date.parse('2026-08-14T04:01:00Z'));
  assert.equal((await send(path, handler, body)).status, 410);
  assert.equal((await handler.onRequestGet({ env })).status, 410);
  assert.equal(count('picnic_signups'), 1);
  mock.timers.setTime(Date.parse('2027-01-01T16:00:00Z'));
  for (const h of [party, fieldDay, w1aw]) assert.equal((await h.onRequestGet({ env })).status, 410);
  mock.timers.setTime(Date.parse('2026-06-01T16:00:00Z'));
});

test('a W1AW slot stops at three', async () => {
  const [path, handler, body] = jsonForms[5];
  const statuses = await Promise.all([1, 2, 3, 4, 5].map(() => send(path, handler, body).then(r => r.status)));
  assert.deepEqual(statuses.sort(), [200, 200, 200, 409, 409]);
  assert.equal(count('w1aw_signups'), 3);
});
