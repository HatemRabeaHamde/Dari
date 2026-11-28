// Load test for Dari. Visitors browse the catalogue (most traffic) and a few send a form.
//
//   API only (what the database and NestJS can take):
//     k6 run -e BASE=http://localhost:4000/api deploy/loadtest/k6.js
//   The whole site through Caddy, from another machine (never from the VPS itself):
//     k6 run -e BASE=https://<domain>/api -e SITE=https://<domain> deploy/loadtest/k6.js
//
// Each virtual visitor sends its own X-Forwarded-For so rate limits apply per visitor, as with real traffic.
// Leads made by the test carry source "loadtest": delete them afterwards (see README in this folder).
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = __ENV.BASE || 'http://localhost:4000/api';
const SITE = __ENV.SITE; // optional: also render real pages
const PEAK = Number(__ENV.PEAK || 200);

export const options = {
  scenarios: {
    browse: {
      executor: 'ramping-vus',
      stages: [
        { duration: '30s', target: Math.round(PEAK / 4) },
        { duration: '1m', target: PEAK },
        { duration: '30s', target: 0 },
      ],
      exec: 'browse',
    },
    forms: { executor: 'constant-arrival-rate', rate: 2, timeUnit: '1s', duration: '2m', preAllocatedVUs: 5, exec: 'sendLead' },
  },
  thresholds: {
    'http_req_failed{scenario:browse}': ['rate<0.01'],
    'http_req_duration{scenario:browse}': ['p(95)<500'],
    'http_req_duration{scenario:forms}': ['p(95)<800'],
  },
};

const visitor = () => ({ headers: { 'x-forwarded-for': `10.${__VU % 250}.${Math.floor(__ITER / 250) % 250}.${(__ITER % 250) + 1}` } });
const cities = ['marrakech', 'casablanca', 'tangier', 'fes'];
const types = ['villa', 'riad', 'apartment', 'house'];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export function setup() {
  const res = http.get(`${BASE}/properties?pageSize=50`);
  return { refs: res.json('items').map((p) => p.ref) };
}

export function browse({ refs }) {
  const params = visitor();
  const list = http.get(`${BASE}/properties?city=${pick(cities)}&type=${pick(types)}&sort=newest`, params);
  check(list, { 'list 200': (r) => r.status === 200 });
  sleep(1);

  const ref = pick(refs);
  const home = http.get(`${BASE}/properties/${ref}`, params);
  check(home, { 'property 200': (r) => r.status === 200 });
  const similar = http.get(`${BASE}/properties/${ref}/similar`, params);
  check(similar, { 'similar 200': (r) => r.status === 200 });

  if (SITE) {
    const page = http.get(`${SITE}/en/properties/${ref}`, params);
    check(page, { 'page 200': (r) => r.status === 200 });
  }
  sleep(2);
}

export function sendLead() {
  const res = http.post(
    `${BASE}/leads`,
    JSON.stringify({ kind: 'contact', phone: '+212600000000', source: 'loadtest', message: 'k6 load test' }),
    { headers: { 'content-type': 'application/json', 'x-forwarded-for': `172.16.${__VU}.${(__ITER % 250) + 1}` } },
  );
  check(res, { 'lead 201': (r) => r.status === 201 });
}
