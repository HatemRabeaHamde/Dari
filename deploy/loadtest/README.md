# Load test

`k6.js` ramps up visitors who browse the catalogue (filtered list, a home, its similar homes) and, in parallel,
2 forms a second. Each visitor has its own address, so the API's per-visitor rate limits behave as in production.

```bash
# API only
k6 run -e BASE=http://localhost:4000/api -e PEAK=200 deploy/loadtest/k6.js
# Whole site through Caddy, from another machine (never from the VPS: k6 would compete with the site for CPU)
k6 run -e BASE=https://<domain>/api -e SITE=https://<domain> -e PEAK=200 deploy/loadtest/k6.js
```

Passes when, while browsing, fewer than 1% of requests fail and 95% answer within 500 ms.

Afterwards, delete the test's leads:

```bash
docker compose exec postgres psql -U dari -d dari -c "DELETE FROM \"Lead\" WHERE source = 'loadtest';"
```

## Results

| Date | Where | Peak visitors | Requests/s | p95 | Failed |
|---|---|---|---|---|---|
| 2026-11-24 | MacBook, API + Postgres on the same machine | 200 | 95 | 25 ms | 0% |
| 2026-11-24 | MacBook, API + Postgres on the same machine | 1000 | 468 | 38 ms | 0% |

Run it again on the VPS (from outside) before launch: the KVM 2 has 2 vCPUs shared by web, API and Postgres.
