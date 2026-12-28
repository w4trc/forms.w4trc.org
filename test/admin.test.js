import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { SignJWT, exportJWK, generateKeyPair } from 'jose';
import { onRequest as surveyGate } from '../functions/survey/admin/_middleware.js';
import { onRequest as partyGate } from '../functions/christmas-party/admin/_middleware.js';
import * as survey from '../functions/survey/admin/responses.js';
import * as party from '../functions/christmas-party/admin/signups.js';
import * as publicSurvey from '../functions/api/survey/responses.js';
import * as publicParty from '../functions/api/christmas-party/signups.js';

const TEAM = 'team.test';
const AUD = 'club-aud';
const SITE = 'https://forms.w4trc.org';
const club = await generateKeyPair('RS256');
const stranger = await generateKeyPair('RS256');
const jwk = { ...(await exportJWK(club.publicKey)), kid: 'k1', alg: 'RS256', use: 'sig' };

globalThis.fetch = async (url) => {
  assert.equal(String(url), `https://${TEAM}/cdn-cgi/access/certs`);
  return Response.json({ keys: [jwk] });
};

const token = ({ aud = AUD, iss = `https://${TEAM}`, exp = '1h', key = club, claims = { email: 'officer@w4trc.org' } } = {}) =>
  new SignJWT(claims).setProtectedHeader({ alg: 'RS256', kid: 'k1' }).setIssuer(iss).setAudience(aud).setIssuedAt().setExpirationTime(exp).sign(key.privateKey);

let queries;
const db = {
  prepare(sql) {
    queries.push(sql);
    const statement = { bind: () => statement, run: async () => ({}), all: async () => ({ results: [{ id: 1, name: 'Pat', answers: '{}' }] }) };
    return statement;
  },
};
const env = { db, ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD };
beforeEach(() => { queries = []; });

const admin = [
  ['/survey/admin/responses', surveyGate, survey],
  ['/christmas-party/admin/signups', partyGate, party],
];
function run([path, gate, handlers], { method = 'GET', headers = {}, site = SITE, vars = {} } = {}) {
  const request = new Request(`${site}${path}${method === 'DELETE' ? '?id=1' : ''}`, { method, headers });
  const context = { request, env: { ...env, ...vars } };
  const handler = method === 'DELETE' ? handlers.onRequestDelete : handlers.onRequestGet;
  return gate({ ...context, next: () => handler(context) });
}
async function assertClosed(options) {
  queries = [];
  for (const route of admin) {
    for (const method of ['GET', 'DELETE']) {
      const res = await run(route, { ...options, method, headers: { Origin: SITE, ...options.headers } });
      assert.equal(res.status, 403, `${method} ${route[0]}`);
    }
  }
  assert.deepEqual(queries, []);
}
const withToken = async (o) => ({ headers: { 'Cf-Access-Jwt-Assertion': await token(o) } });

test('closed without a login, and to the old shared keys', async () => {
  await assertClosed({});
  await assertClosed({ headers: { Authorization: 'Bearer old-key' }, vars: { SURVEY_ADMIN_KEY: 'old-key', CHRISTMAS_ADMIN_KEY: 'old-key' } });
  await assertClosed({ headers: { 'Cf-Access-Authenticated-User-Email': 'officer@w4trc.org' } });
});

test('closed to forged, expired and wrong-application tokens', async () => {
  await assertClosed({ headers: { 'Cf-Access-Jwt-Assertion': 'junk' } });
  await assertClosed(await withToken({ key: stranger }));
  await assertClosed(await withToken({ exp: 1 }));
  await assertClosed(await withToken({ aud: 'another-app' }));
  await assertClosed(await withToken({ iss: 'https://other.cloudflareaccess.com' }));
  await assertClosed(await withToken({ claims: {} }));
});

test('closed until Access is configured', async () => {
  await assertClosed({ ...(await withToken()), vars: { ACCESS_AUD: '' } });
  await assertClosed({ ...(await withToken()), vars: { ACCESS_TEAM_DOMAIN: '' } });
});

test('open for a signed-in officer', async () => {
  const { headers } = await withToken();
  for (const route of admin) {
    const list = await run(route, { headers });
    assert.equal(list.status, 200);
    assert.equal((await list.json())[0].name, 'Pat');
    assert.equal((await run(route, { method: 'DELETE', headers: { ...headers, Origin: SITE } })).status, 200);
  }
});

test('deletes from other sites are refused', async () => {
  const { headers } = await withToken();
  for (const route of admin) {
    assert.equal((await run(route, { method: 'DELETE', headers: { ...headers, Origin: 'https://evil.test' } })).status, 403);
    assert.equal((await run(route, { method: 'DELETE', headers })).status, 403);
  }
  assert.deepEqual(queries, []);
});

test('DEV_ADMIN_EMAIL works on localhost only', async () => {
  const vars = { DEV_ADMIN_EMAIL: 'dev@example.com', ACCESS_AUD: '' };
  assert.equal((await run(admin[0], { site: 'http://localhost:8788', vars })).status, 200);
  await assertClosed({ vars });
});

test('the public API can submit but not read or delete admin data', async () => {
  assert.deepEqual(Object.keys(publicSurvey), ['onRequestPost']);
  assert.equal(publicParty.onRequestDelete, undefined);
  mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-01T17:00:00Z') }); // before the party
  await publicParty.onRequestGet({ env });
  mock.timers.reset();
  assert.doesNotMatch(queries[0], /SELECT id|created_at\s+FROM/);
});
