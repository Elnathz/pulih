import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';

const baseUrl = (
  process.env.LOAD_TEST_BASE_URL ?? 'http://127.0.0.1:3001'
).replace(/\/+$/, '');
const vus = Number(process.env.LOAD_TEST_VUS ?? '20');
const durationSec = Number(process.env.LOAD_TEST_DURATION_SEC ?? '10');
const bearerToken = process.env.LOAD_TEST_BEARER_TOKEN ?? '';
const expenseCategoryId =
  process.env.LOAD_TEST_CATEGORY_ID ?? '9a100000-0000-4000-8000-000000000005';
const occurredOn =
  process.env.LOAD_TEST_OCCURRED_ON ??
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(
    new Date(),
  );

if (!Number.isInteger(vus) || vus < 1 || vus > 100) {
  throw new Error('LOAD_TEST_VUS must be an integer between 1 and 100');
}
if (!Number.isInteger(durationSec) || durationSec < 1 || durationSec > 60) {
  throw new Error('LOAD_TEST_DURATION_SEC must be an integer between 1 and 60');
}

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(
    sorted.length - 1,
    Math.ceil((p / 100) * sorted.length) - 1,
  );
  return Number(sorted[idx].toFixed(1));
}

async function runScenario(name, makeRequest) {
  const latencies = [];
  const statusCounts = new Map();
  let errors = 0;
  const endAt = performance.now() + durationSec * 1000;
  const startedAt = performance.now();

  async function worker() {
    while (performance.now() < endAt) {
      const t0 = performance.now();
      try {
        const res = await makeRequest();
        await res.arrayBuffer();
        const elapsed = performance.now() - t0;
        latencies.push(elapsed);
        statusCounts.set(res.status, (statusCounts.get(res.status) ?? 0) + 1);
        if (res.status < 200 || res.status >= 300) {
          errors += 1;
        }
      } catch {
        const elapsed = performance.now() - t0;
        latencies.push(elapsed);
        statusCounts.set('NETWORK_ERROR', (statusCounts.get('NETWORK_ERROR') ?? 0) + 1);
        errors += 1;
      }
    }
  }

  await Promise.all(Array.from({ length: vus }, () => worker()));
  const wallSec = (performance.now() - startedAt) / 1000;
  latencies.sort((a, b) => a - b);
  const total = latencies.length;
  const errorRate = total > 0 ? Number(((errors / total) * 100).toFixed(2)) : 0;

  return {
    name,
    vus,
    durationSec: Number(wallSec.toFixed(2)),
    totalRequests: total,
    rps: Number((total / wallSec).toFixed(1)),
    errors,
    errorRatePercent: errorRate,
    p50Ms: percentile(latencies, 50),
    p95Ms: percentile(latencies, 95),
    p99Ms: percentile(latencies, 99),
    maxMs: latencies.length ? Number(latencies[latencies.length - 1].toFixed(1)) : 0,
    statuses: Object.fromEntries(statusCounts.entries()),
  };
}

const publicEndpoints = [
  '/api/v1/health',
  '/api/v1/education/articles',
  '/api/v1/interventions/templates',
  '/api/v1/screening/instruments/current',
];

const authedReadEndpoints = [
  '/api/v1/me',
  '/api/v1/dashboard',
  '/api/v1/karya/jobs',
  '/api/v1/finance/summary',
];

let pubIndex = 0;
let authReadIndex = 0;

const results = [];

results.push(
  await runScenario('public_reads_mix', () => {
    const path = publicEndpoints[pubIndex++ % publicEndpoints.length];
    return fetch(`${baseUrl}${path}`, { headers: { accept: 'application/json' } });
  }),
);

if (bearerToken) {
  results.push(
    await runScenario('authed_reads_mix', () => {
      const path = authedReadEndpoints[authReadIndex++ % authedReadEndpoints.length];
      return fetch(`${baseUrl}${path}`, {
        headers: {
          accept: 'application/json',
          authorization: `Bearer ${bearerToken}`,
        },
      });
    }),
  );

  results.push(
    await runScenario('authed_finance_mutation', () =>
      fetch(`${baseUrl}/api/v1/finance/transactions`, {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'content-type': 'application/json',
          authorization: `Bearer ${bearerToken}`,
          'idempotency-key': randomUUID(),
        },
        body: JSON.stringify({
          categoryId: expenseCategoryId,
          direction: 'EXPENSE',
          amountIdr: '15000',
          occurredOn,
          note: 'Uji beban sintetis WBS 6.5',
        }),
      }),
    ),
  );
}

console.log(
  JSON.stringify(
    {
      measuredAt: new Date().toISOString(),
      target: baseUrl,
      vus,
      durationSec,
      scenarios: results,
    },
    null,
    2,
  ),
);
