# Runbook

## Dashboards

`docker compose up --build`, then open Grafana on http://localhost:3001 → *Shipyard / Shipyard service*.

## Alerts

| Alert                     | Meaning                                         | First steps                                                                 |
| ------------------------- | ----------------------------------------------- | --------------------------------------------------------------------------- |
| `ShipyardHighLatency`     | p95 over 500ms for 5 minutes                    | Check the *p95 latency by route* panel. Reports are the usual suspects.     |
| `ShipyardErrorRate`       | More than 2% 5xx responses                      | Check logs for `"level":"error"`. Look at recent deploys.                   |
| `ShipyardStoreQueryStorm` | More than 5k store round trips per second       | Check *Store round trips* panel by `table/op`; usually an N+1 in a report.  |

## Useful commands

```bash
# what is the store doing?
curl localhost:3000/admin/stats

# simulate a slow database
curl -XPOST localhost:3000/admin/latency -H 'content-type: application/json' -d '{"ms": 2}'

# reset demo data
curl -XPOST 'localhost:3000/admin/reset?orders=5000'
```

## Background jobs

```bash
curl localhost:3000/admin/jobs     # queue size, failures, last errors
```

The ERP team monitors their side; if they report problems with orders we sent, check
`shipyard_jobs_failed_total` and the `job failed` warnings in the logs first.

## Known issues

- The service occasionally restarts in production with an `UnhandledPromiseRejection`. We have
  not been able to reproduce it yet.
- Memory slowly grows over days; a weekly restart keeps it under control.
