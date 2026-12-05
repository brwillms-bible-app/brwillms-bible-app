# Emmaus analytics digest

A short, plain-language readout of the five signals behind the web-only vs. native decision.
Source: `GET /api/metrics/summary` (read-only, aggregate counts, no user data).

## Schedule (default)

- Weekly, Monday 8:00 AM Central, covering the previous Monday to Sunday.
- Posted in Barry's Grok Bot chat. Channel and frequency can be changed anytime; the digest content does not depend on either.

## How the digest is built

1. Call the summary twice via one request with `compare=prev`:
   `GET /api/metrics/summary?from=<Monday>&to=<Sunday>&compare=prev`
   with header `x-metrics-key: <value of METRICS_SUMMARY_KEY>` (days are UTC).
2. Use `signals` for this week, `previous.signals` for last week, and `change` for week-over-week.
3. If `store.durable` is `false`, say so: counts came from a memory store and are not reliable (see `docs/analytics.md`).
4. If every count is zero, say collection is on but nothing came in yet; don't invent trends.

## Format

One short paragraph, then exactly five lines. Rates as percentages, changes as "up/down X points" for rates and "up/down N" for counts, "no change", or "n/a" when last week had no data.

```
Emmaus, week of Nov 23–29. <One to three sentences: the headline, e.g. whether the web is
holding people back, and the single most notable change.>

1. Installs: 12% of returning readers added Emmaus to their Home Screen (3 installs), up 4 points.
2. 7-day retention: 41% of new readers came back within a week (20 new), down 2 points.
3. Reminders: not capturable yet, no reminder feature exists.
4. Offline failures: 5 audio and 1 art load failures, 4 of them while offline, up 2.
5. App Store interest: 3 yes, 1 no (75% yes), 4 votes total.
```

Field mapping:

| Line | Fields |
|---|---|
| Installs | `install.installRate`, `install.installs`, `change.installRate` |
| 7-day retention | `retention.retention7d`, `retention.newDevices`, `change.retention7d` |
| Reminders | `reminders.capturable`; if true: `optIn`, `optOut`, `opens`, `change.reminderOptIn` |
| Offline failures | `offlineFailures.byKind`, `whileOffline`, `change.audioFailures`, `change.artFailures` |
| App Store interest | `appStore.yes`, `appStore.no`, `appStore.yesShare`, `change.appStoreYesShare` |

## Reading the numbers honestly

- Everything is a per-device count; there are no user IDs, so "readers" means devices/browsers.
- Retention is a same-period approximation (`returned_d1_7 / first_visit`); it settles after a few weeks.
- Install rate = installs / devices that came back at least once. iPhone installs are only detected when the app is first launched from the Home Screen.
- Small numbers (under about 20 new devices) move a lot week to week; say "too early to read" rather than calling a trend.
- Decision gates (agree the cutoffs before the test starts): native is worth pursuing when two or more of retention flattening because of platform limits, install give-ups, frequent offline failures, and App Store "yes" votes show up together.
