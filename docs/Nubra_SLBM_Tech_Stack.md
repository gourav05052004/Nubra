# Tech Stack: SLBM Page & Order Journey

Companion to `Nubra_SLBM_PRD.md`. Two layers: **(A) the prototype** you submit for the case, and **(B) a production reference** showing how it would be built for real. Nubra's actual internal stack is unknown, so layer B is a suggestion to validate with their engineering team `[VERIFY]`.

---

## A. Prototype stack (what you build for the case)

**Goal:** a clickable, shareable web prototype with mocked data and toggles for failure states. Speed matters more than polish (the case says 4 to 6 hours).

| Layer | Choice | Why |
|---|---|---|
| Build tool | **Lovable** (alt: Bolt, Figma + Figma Make) | Fastest path from the prompt in PRD §5.2 to a shareable link; satisfies "add the prompts you used" |
| Framework | **React 18 + Vite + TypeScript** | Lovable's default; component model suits multi-screen flows |
| Styling | **Tailwind CSS + shadcn/ui** | Clean, trust-first look with bottom sheets, dialogs, tabs, accordions built in |
| Routing | **React Router** | Holdings → SLBM → Ticket → Review → Status → My Lending |
| State | **React Context or Zustand** | Holds order state machine (`submitted → pending → matched`) and demo toggles |
| Data | **Static JSON mock + in-memory store** (optional **MSW** to mock API calls) | No backend needed; MSW makes screens behave like they call real APIs |
| Animation | **Framer Motion** (light use) | Status timeline progress, sheet transitions |
| Icons | **lucide-react** | Consistent, lightweight |
| Charts (optional) | **Recharts** | Earnings-over-time sparkline on the Active Lend screen |
| Analytics (mock) | Small `track(event, props)` helper logging to console / a debug panel | Demonstrates the event plan in PRD §4.4 without a real vendor |
| Hosting | Lovable preview link, or **Vercel / Netlify** | Public view link, no login needed |

### Prototype architecture notes
- **Order state machine:** one reducer controlling `Draft → Submitted → Pending → Matched | PartiallyMatched | Rejected | Expired → Active → Closed`. All screens read from it, so failure states are just different transitions.
- **Demo controls menu (hidden, bottom-corner):** buttons to force *Rejected (F1)*, *Expired/unmatched (F2)*, *Partial match (F3)*, *Happy path*. This lets reviewers see every state in under two minutes.
- **Estimator function:** pure function `estimate(qty, price, feePct, tenureDays)`; returns a low–high range and a timestamp. Mirrors the PRD appendix formula.
- **Mock dataset:** 5 holdings, 3 eligible, 1 partially pledged (to trigger F1 naturally), fee bands per stock.
- **Accessibility and mobile:** build mobile-first (390px width), test at desktop width.

### Suggested folder structure
```
src/
  pages/        Holdings, SlbmLanding, OrderTicket, Review, OrderStatus, MyLending
  components/   EarnVsGiveUpCard, SafetyCard, EarningsEstimator, StatusTimeline,
                FailureBanner, DemoControls
  state/        orderMachine.ts, store.ts
  mocks/        holdings.json, feeBands.json, handlers.ts (MSW)
  lib/          estimate.ts, track.ts, format.ts
```

---

## B. Production reference architecture

### B1. Client
| Concern | Choice |
|---|---|
| Mobile apps | **React Native (TypeScript)** or native Kotlin/Swift, matching Nubra's current clients `[VERIFY]` |
| Web | **Next.js / React + TypeScript** |
| Design system | Shared component library; same tokens as the prototype |
| Realtime status | **WebSocket / SSE** for order status updates, with polling fallback |
| Feature flags | **LaunchDarkly / Unleash / PostHog flags** for beta rollout (5% cohort) |

### B2. Backend services (domain-oriented)
| Service | Responsibility |
|---|---|
| **SLBM Eligibility Service** | Which holdings are lendable: free quantity (unpledged, unblocked), eligible securities list, lot sizes |
| **SLBM Estimator Service** | Fee bands per security and tenure, earnings range, data timestamp |
| **SLBM Order Service** | Validate, create idempotent lend orders, manage lifecycle and state machine, modify/cancel/recall |
| **Broker/OMS Adapter** | Translates Nubra orders to the exchange SLBM order interface and returns statuses |
| **Depository (DP) Adapter** | Share blocking/unblocking and return of shares via CDSL/NSDL `[VERIFY]` |
| **Ledger / Fees Service** | Fee accrual, credit, charges |
| **Notification Service** | Push, SMS, email, in-app for matched / expiring / maturing / returned |
| **Reporting Service (v2)** | Earnings statements, tax summaries |

- **Language/runtime:** Go, Java/Kotlin or Node.js (TypeScript), whichever Nubra uses `[VERIFY]`
- **API style:** REST + OpenAPI for clients; gRPC between internal services
- **Orchestration:** order lifecycle modelled as a **state machine / saga** so partial failures (e.g. exchange accepted, DP block failed) roll back cleanly

### B3. Data and messaging
| Need | Choice |
|---|---|
| Transactional store | **PostgreSQL** (orders, lends, fee accruals) |
| Cache | **Redis** (holdings snapshot, fee bands, idempotency keys, rate limits) |
| Event bus | **Kafka / Redpanda / SNS+SQS** for `OrderPlaced`, `OrderMatched`, `OrderExpired`, `LendReturned` |
| Analytics warehouse | **BigQuery / Snowflake / ClickHouse** fed from events |
| Product analytics | **PostHog / Mixpanel / Amplitude** (events from PRD §4.4) |

### B4. Reliability, integrity and the guardrails
Maps directly to the PRD guardrails (**G2: order integrity**, **G1: regret/complaints**):
- **Idempotency keys** on order placement so a network retry never creates a duplicate order (covers edge state F7)
- **"Status unknown" prevention:** reconcile with exchange/DP on a schedule; if an order has no confirmed state after N seconds, show "checking" and auto-resolve
- **Audit log** of every state transition and consent acknowledgement (who, when, what text version)
- **Reconciliation jobs** (daily): positions, locked shares, fee accruals vs exchange/clearing statements
- **Rate limiting and circuit breakers** around exchange/DP integrations

### B5. Security and compliance
- Authn/authz via Nubra's existing identity (OAuth2/OIDC, device binding, TOTP/biometric re-auth before order placement)
- Encryption in transit (TLS) and at rest; PII and demat identifiers masked in logs
- **Consent versioning:** store which version of the risk/trade-off text the user accepted
- Regulatory disclosures and estimate language reviewed by compliance `[VERIFY]`; retention per regulatory requirements `[VERIFY]`

### B6. Observability and delivery
| Area | Choice |
|---|---|
| Metrics / dashboards | Prometheus + Grafana, or Datadog |
| Logs / tracing | OpenTelemetry + Loki/ELK, Jaeger/Tempo |
| Alerts | Rejection rate > 5%, status-unknown > 0.1%, match-rate drop, exchange latency |
| Error tracking | Sentry |
| CI/CD | GitHub Actions → containers on Kubernetes (or ECS), staged rollout |
| Testing | Unit + contract tests for adapters, end-to-end tests for the order state machine, exchange sandbox/UAT for SLBM flows |

---

## C. How the stack supports the metrics

| PRD metric | Stack component that powers it |
|---|---|
| Funnel steps 1–6 (reach → order placed) | Client `track()` events → PostHog/Mixpanel |
| Order accepted rate, rejection reasons | Order Service + OMS Adapter events → warehouse + Grafana |
| Match rate (daily) | `OrderMatched` / `OrderExpired` events on the bus |
| North star: Monthly Active Lenders | Warehouse query over matched lend positions |
| G1: recall within 7 days, complaints | Order Service recall events + support tool tags |
| G2: unknown-state incidents | Reconciliation job + alerting |

---

## D. Recommended minimal path (for the case)

1. **Lovable + React/TS + Tailwind + shadcn/ui**, mock data in JSON
2. Order state machine with **demo controls** for F1, F2 (and F3)
3. Mock `track()` helper and a visible event log panel
4. Publish with public view access; paste prompt and link into the submission

Layer B stays as a short appendix. It shows you know how the prototype would turn into a real system without implying you built it.
