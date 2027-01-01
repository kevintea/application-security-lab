# Application Security Lab

Can support tell when a booking was cancelled without storing a passenger profile?

For the fictional booking `DEMO-K7Q2`, a date change completed on March 5. The cancellation completed on March 6 at 12:15 UTC. A separate request for `DEMO-M4P9` was declined. Checking the outcome matters before telling a passenger that a booking was cancelled.

## Reproduce locally

Use Node.js 24 and npm. From the repository root run

```sh
npm ci --ignore-scripts
npm run typecheck
npm run demo
```

Open `reports/index.html` in a modern browser. Use Tab and the arrow keys to switch requests. Compare the support answer with the event and download the selected JSON. All examples and downloads are embedded. Only the optional OWASP links lead off the page.

`npm test` runs the five [contract checks](test/events.test.ts) alone. `npm run demo` runs them before generating evidence. A failed run exits without publishing new results. Any files from a prior run are stale until the next success. GitHub Actions packages the same four files as `support-evidence`.

| File under `reports/` | Purpose |
| --- | --- |
| `index.html` | Interactive comparison, field dictionary, checks and decision matrix |
| `events.json` | Three synthetic records for two booking references |
| `event.schema.json` | Closed JSON Schema, draft 7 |
| `contract.json` | Vitest check titles and outcomes only |

## Support contract

The [builder](src/events.ts) selects each value explicitly and accepts an injected clock. It ignores unrelated booking properties. The [event schema](src/event.schema.json) rejects extra properties on the resulting record. Ajv also checks that each timestamp round-trips through a UTC date. The two fixture references are fixed. They have no lookup table or connection to real people.

| Field | Allowed values | Support question |
| --- | --- | --- |
| `action` | `cancel`, `reschedule` | Which change was requested? |
| `occurredAt` | UTC date and time with milliseconds and Z | When did the operation finish? |
| `reference` | `DEMO-K7Q2`, `DEMO-M4P9` | Which requests concern the same booking? |
| `result` | `completed`, `declined` | Did the change take effect? |

Email, phone and passenger notes serve no purpose for these questions. They are excluded from every event. The report generator discards raw runner details, including local file paths. It writes synthetic artifacts to the local reports folder. There is no booking service, database, telemetry or external logging integration.

## Decision matrix

Selected references from [OWASP ASVS 5.0.0 V16](https://github.com/OWASP/ASVS/blob/v5.0.0/5.0/en/0x25-V16-Security-Logging-and-Error-Handling.md) and the [OWASP Logging Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html#data-to-exclude) inform this design.

| Guidance | Decision and example | Evidence |
| --- | --- | --- |
| 16.2.1, event context | Correlate the two operations on K7Q2. Keep the declined M4P9 outcome distinct. | C1, C2 |
| 16.2.2, UTC timestamps | Convert 09:15 at UTC−03 to 12:15 UTC on March 6. | C3 |
| 16.2.5 and data to exclude | Select four fields even when a booking includes synthetic contact details. Reject any additional field on the emitted record. | C4, C5 |

This lab demonstrates a limited support view. A broader audit trail might need other context. The exercise does not assess distributed clock synchronization, real-world identifiers, access control or retention. No ASVS certification or system-wide conformance is claimed.
