# Emmaus analytics (web-first, native-later test)

Anonymous counts for five signals. Off unless the build flag is set. No cookies, IDs, IP storage, or third-party scripts.

## Switches

| What | Name | Where | Default |
|---|---|---|---|
| Master flag (build-time, also read by the API routes) | `NEXT_PUBLIC_ANALYTICS=1` | build env. Preview: `vercel deploy --build-env NEXT_PUBLIC_ANALYTICS=1`. No project env var needed. | off |
| Summary read key | `METRICS_SUMMARY_KEY` | server env, sent as header `x-metrics-key` | unset: summary route returns 404 |
| Durable counts (optional) | `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN` (or Vercel KV `KV_REST_API_URL` + `KV_REST_API_TOKEN`) | server env | unset: in-memory store (not durable) |

Browsers sending Do Not Track or Global Privacy Control are never counted, and nothing is written to their storage.

## Events (allowlist in `src/lib/analyticsSchema.ts`)

| Signal | Event | Fires |
|---|---|---|
| Install | `returning_visit {display, kind}` | once per day on a visit after the first-seen day; `kind=first_return` once per device (the install-rate denominator) |
| Install | `a2hs_installed {via}` | once per device: native prompt accepted, `appinstalled`, or first standalone launch (covers iPhone) |
| Install | `launched_standalone` | once per day when opened from the Home Screen |
| Install | `a2hs_prompt {outcome}` | native install prompt shown / accepted / dismissed |
| Install | `a2hs_card {placement, action}`, `a2hs_steps {platform, action}` | Home card shown (once a day) or dismissed; browser/iOS steps shown or hidden |
| Retention | `first_visit`, `returned_d1_7`, `returned_d8_plus` | each at most once per device, bucketed on the device from a stored first-seen date |
| Reminders | `reminder_optin`, `reminder_optout`, `reminder_open` | names and helpers only. No reminder feature exists, so not capturable yet |
| Offline | `load_failure {kind, online, reason, area}` | audio `error`/`stalled` and image `error` (capture-phase listeners; one per kind+reason per page session, max 5) |
| App Store | `app_store_vote {answer}` | one optional Yes/No per device, Settings only |

## Sink

`track()` sends `POST /api/metrics` (same origin). The route validates against the allowlist, increments a daily counter in the store, and logs one line (`[metric] name|k=v`). In dev it only `console.debug`s.

Vercel Web Analytics: `@vercel/analytics` is not in this repo. Custom events there need the package plus a plan feature and a dashboard setting, which this work does not change, so a same-origin sink was built instead.

## What Barry must approve to collect real data in production

1. Set `NEXT_PUBLIC_ANALYTICS=1` for the production build (a Vercel project env var change, then a redeploy). Until then production is unchanged.
2. Set `METRICS_SUMMARY_KEY` (a long random value he or the routine owner generates) so the weekly digest can read counts.
3. Durable storage, because serverless memory resets: connect an Upstash Redis (Vercel Marketplace / free tier) so it sets `UPSTASH_REDIS_REST_URL`/`TOKEN` (or `KV_REST_API_*`). Free tier is enough for counters. Without it the digest would show unreliable numbers.
4. Ship the release (the "send it live" step) that includes this branch.
5. Confirm the privacy line in Settings and pick the pass/fail cutoffs before the 4–6 week test starts.
Nothing here needs a paid plan.
