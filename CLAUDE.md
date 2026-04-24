# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

---

## Project Overview

**TravelBuddy** is an AI-powered travel planning web app. Users enter origin, destination, dates, budget, and party size; multiple specialized AI agents (Claude tool-use) search the web/APIs in real time and stream flights, hotels, a day-by-day itinerary, attractions, restaurants, and a budget estimate directly to the browser.

**Subscription tiers**: Free (view plan on website) vs Paid (₹299/month or ₹999/year via Razorpay) which unlocks PDF download and saved itineraries.

---

## Three-Tier Architecture

```
Browser (Next.js 15)
    │  REST + EventSource SSE
    ▼
Spring Boot 3.3.4  ──  MySQL 8  ──  Redis 7
    │  POST /orchestrate + SSE relay (WebClient reactive)
    ▼
Python FastAPI (port 8001)
    │  Anthropic claude-sonnet-4-6 tool-use loop
    ▼
FlightAgent → Amadeus API
HotelAgent  → Amadeus API
AttractionsAgent → Google Places
RestaurantAgent  → Google Places + Tavily
ItineraryAgent   → Claude API (separate call)
BudgetAgent      → Pure aggregation
```

The **Spring Boot backend never calls Claude** — it is the auth/DB/SSE relay gateway. The **Python agents layer is the only Claude caller**. The frontend receives SSE events and updates Zustand state incrementally.

---

## Commands

### Agents (Python)

```bash
cd agents
python -m venv .venv && source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn agents.main:app --reload --port 8001              # dev server
python -m pytest                                          # tests
```

### Backend (Spring Boot / Java 21)

```bash
cd backend
./mvnw spring-boot:run -Dspring-boot.run.profiles=local   # run
./mvnw test                                               # all tests
./mvnw test -Dtest=ClassName#methodName                   # single test
./mvnw package -DskipTests                                # build JAR
./mvnw verify                                             # tests + integration
```

### Frontend (Next.js)

```bash
cd frontend
npm install
npm run dev                                               # port 3000
npm run build                                             # production build
npm run start                                             # serve production build
npx tsc --noEmit                                          # type-check only
```

### Full Stack (Docker)

```bash
cp .env.example .env                                      # fill in keys
cd infra
docker compose up --build                                 # all 6 services
docker compose up --build agents backend                  # partial rebuild
docker compose logs -f backend agents                     # tail logs
docker compose down -v                                    # destroy volumes
bash scripts/dev.sh                                       # dev stack with hot-reload
bash scripts/health-check.sh                              # curl all services
bash scripts/backup.sh                                    # mysqldump
bash scripts/restore.sh path/to/backup.sql.gz            # restore
```

### Database

```bash
docker exec -it tb_mysql mysql -u tb_user -p travelbuddy # MySQL shell
docker exec -it tb_redis redis-cli                        # Redis shell
redis-cli keys "sse:session:*"                            # active planning sessions
```

---

## Repository Layout

```
TravelBuddy/
├── agents/                     # Python FastAPI — all AI/API work
│   ├── agents/                 # Agent classes (OrchestratorAgent + sub-agents)
│   ├── integrations/           # Raw API clients (Amadeus, Google Places, Tavily)
│   ├── models/                 # Pydantic models (request, response, SSE events)
│   ├── routers/                # FastAPI routes (/health, /orchestrate)
│   ├── streaming/              # SSE wire-format emitter
│   ├── tools/                  # Claude tool_use schemas (ALL_TOOLS list)
│   ├── config/settings.py      # pydantic-settings + @lru_cache
│   ├── main.py                 # FastAPI app, CORS, GZip, lifespan
│   ├── requirements.txt
│   └── Dockerfile
├── backend/                    # Spring Boot — auth, DB, SSE relay
│   └── src/main/java/com/travelbuddy/
│       ├── controller/         # REST controllers
│       ├── service/            # Business logic
│       ├── domain/             # JPA entities
│       ├── dto/                # Request/Response DTOs
│       ├── repository/         # Spring Data JPA
│       ├── security/           # JWT filter + provider + UserDetailsServiceImpl
│       ├── config/             # SecurityConfig, WebClientConfig
│       └── exception/          # GlobalExceptionHandler + custom exceptions
├── frontend/                   # Next.js 15 App Router
│   └── src/
│       ├── app/                # Pages (page.tsx, plan/, pricing/, profile/, auth/)
│       ├── components/         # UI components (planning/, ui/, Logo.tsx, SignInModal.tsx, UpgradeModal.tsx)
│       ├── lib/                # api.ts, stream.ts, types.ts, utils.ts
│       ├── store/              # Zustand stores (authStore.ts, tripStore.ts)
│       └── styles/             # SCSS modules (landing.module.scss + variables)
├── infra/
│   ├── docker-compose.yml
│   ├── docker-compose.dev.yml  # Override for hot-reload
│   ├── mysql/init.sql
│   └── nginx/                  # nginx.conf + conf.d/{travelbuddy,travelbuddy-dev}.conf
├── scripts/                    # setup.sh, deploy.sh, dev.sh, backup.sh, etc.
└── .env.example                # Template for all environment variables
```

---

## SSE Event Flow (The Core)

This is the most critical path to understand:

```
1. Frontend: POST /api/v1/trips              → creates Trip in MySQL
2. Frontend: POST /api/v1/plan/start         → backend stores trip in Redis,
                                               returns sessionId
3. Frontend: EventSource /api/v1/stream/{id}?token={jwt}
                │
4. Backend StreamController → SseRelayService.streamPlanningEvents()
                │
5. Backend WebClient: POST agents:8001/orchestrate  (JSON body with trip data)
                │
6. Python FastAPI /orchestrate → OrchestratorAgent.run_stream()
                │  asyncio.gather() parallel tool calls
                │  → FlightAgent / HotelAgent / etc.
                │  yields SseEvent objects → format_sse_event() → SSE wire format
                │
7. Spring Boot Flux<String> relays each "data: {...}\n\n" chunk to browser
8. Browser EventSource → useAgentStream hook → tripStore.handleSseEvent()
9. Zustand state update → React re-renders FlightResults, AgentStatusBar, etc.
```

**SSE event types**: `PLANNING_STARTED`, `AGENT_STARTED`, `AGENT_COMPLETE`, `PLANNING_ERROR`, `PLANNING_COMPLETE`

**Each event envelope**:
```json
{
  "event": "AGENT_COMPLETE",
  "session_id": "uuid",
  "agent_name": "FlightAgent",
  "status": "COMPLETE",
  "data": [...],
  "alternatives": [...],
  "message": "FlightAgent completed",
  "timestamp": "2026-06-15T10:00:00Z"
}
```

---

## Agent Orchestration Pattern

`OrchestratorAgent` runs a **Claude tool-use agentic loop** (max 15 rounds):

1. Builds user message from `PlanRequest`
2. Calls `claude-sonnet-4-6` with `ALL_TOOLS` (6 tools defined in `agents/tools/all_tools.py`)
3. Claude returns `tool_use` blocks (may request multiple tools simultaneously)
4. Backend dispatches all tools in the same round **concurrently** via `asyncio.gather()`
5. Results are cached in `_results_cache` dict — `build_itinerary` and `calculate_budget` are automatically enriched with previously cached `flights`, `hotels`, `attractions`
6. Tool results are fed back to Claude as a `user` message
7. Loop continues until Claude returns a response with no `tool_use` blocks

**Sub-agents are plain Python classes** (`BaseAgent` ABC with `async def run(**kwargs) -> AgentResult`). They do not call Claude — only `OrchestratorAgent` and `ItineraryAgent` use the Anthropic API.

**ItineraryAgent** makes a dedicated Claude call separate from the orchestration loop to generate a structured JSON day-by-day plan.

---

## Authentication & Authorization

**JWT**:
- 24-hour expiry, signed HS256, subject = user email
- `JwtAuthFilter` checks `Authorization: Bearer {token}` header **OR** `?token={jwt}` query param
- Query param support exists specifically for `EventSource` (which cannot set custom headers)

**Subscription gating**:
- `User.isPaid()` checks: `tier == PAID && status == ACTIVE && expiry > now()`
- `SubscriptionService.requirePaidAccess(email)` — called by `PdfService` and `SavedItineraryService`; throws `AccessDeniedException` → 403
- Frontend `authStore.isPaid()` gates the PDF download and save buttons in the UI (free users see a lock icon linking to `/pricing`)

**Razorpay payment verification**:
- Signature = HMAC-SHA256(`{orderId}|{paymentId}`, razorpayKeySecret)
- Verified via `Mac` + `HexFormat.of().formatHex()` in `SubscriptionService.verifyAndActivate()`

---

## Domain Model Summary

| Entity | Key Fields | Notes |
|---|---|---|
| `User` | email, passwordHash, subscriptionTier (FREE/PAID), subscriptionStatus (NONE/ACTIVE/EXPIRED/CANCELLED), subscriptionExpiry | `isPaid()` helper |
| `Trip` | origin, destination, departureDate, returnDate, budgetTotal, currency, partySize, status | status defaults to "PLANNING" — never auto-updated |
| `Itinerary` | OneToOne→Trip, rawJson, OneToMany→ItineraryBlock | rawJson = full Claude output |
| `ItineraryBlock` | dayNumber, blockDate, startTime, endTime, blockType (TRANSPORT/ACCOMMODATION/MEAL/ATTRACTION/FREE), title, lat, lng, price, bookingUrl, sortOrder | Used for PDF generation |
| `Subscription` | plan (MONTHLY/YEARLY), status (PENDING→ACTIVE), razorpayOrderId, startDate, endDate | Created on order; activated on signature verify |
| `SavedItinerary` | itineraryJson (LONGTEXT snapshot), expiresAt, accessible | `accessible=false` set daily at 2 AM by `@Scheduled` job |

**MySQL dialect**: `org.hibernate.dialect.MySQLDialect`. DDL auto-update is on by default (`spring.jpa.hibernate.ddl-auto: update`). UUID primary keys via `@GeneratedValue(strategy = GenerationType.UUID)`.

---

## Redis Usage

| Key pattern | TTL | Contents |
|---|---|---|
| `sse:session:{sessionId}` | 3600s | JSON map of trip fields (built in `SseRelayService.buildTripMap()` to avoid lazy-load issues) |

**Important**: `buildTripMap()` exists because serializing the JPA `Trip` entity directly would trigger lazy-loading of `User`. Always add new trip fields to `buildTripMap()` when they need to be forwarded to the agents layer.

---

## Frontend State Management

**`authStore`** (Zustand + persist to `localStorage`):
```typescript
{ token, userId, email, profile }
isPaid() → profile?.subscriptionTier === 'PAID' && profile?.subscriptionStatus === 'ACTIVE'
```

**`tripStore`** (Zustand, not persisted):
```typescript
{ sessionId, tripId, flights, agentStatuses, planningComplete, planningError, finalMessage }
handleSseEvent(e: SseEvent) // dispatches by event type
reset() // called on mount in PlanView — prevents stale state from prior sessions
```

Event → state mapping in `handleSseEvent`:
- `PLANNING_STARTED` → init `agentStatuses` array from `data.agents`
- `AGENT_STARTED` → set matching agent `status = 'running'`
- `AGENT_COMPLETE` (FlightAgent) → append to `flights`; set agent `status = 'complete'`
- `AGENT_COMPLETE` (other) → set agent `status = 'complete'`
- `PLANNING_COMPLETE` → set `planningComplete = true`, `finalMessage`
- `PLANNING_ERROR` → set `planningError`

---

## Inline Modal Components

These replace page navigations for auth and payments — keep them inline, never redirect.

**`SignInModal`** (`src/components/SignInModal.tsx`):
```typescript
interface SignInModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void       // called after successful login
  message?: string            // context text shown above the form
}
```
Calls `authApi.login()` → `setAuth()` → `onSuccess()`. "Create one" link goes to `/auth/register`.

**`UpgradeModal`** (`src/components/UpgradeModal.tsx`):
```typescript
interface UpgradeModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: (profile: UserProfile) => void   // called after payment verified
  feature?: string    // e.g. "PDF Download", "Save Itineraries"
}
```
Shows YEARLY/MONTHLY plan cards. Full Razorpay flow inline. On success: calls `userApi.getProfile()` then `onSuccess(data)`.

**`Logo`** (`src/components/Logo.tsx`):
```typescript
interface LogoProps {
  size?: number         // default 32
  variant?: 'color' | 'white'   // 'white' for dark/hero backgrounds
  className?: string
}
```
Minimalist SVG globe. Use `variant="white"` on hero backgrounds and dark navbars.

---

## API Client Conventions

All HTTP calls go through `src/lib/api.ts` (Axios). The client:
- Reads `NEXT_PUBLIC_API_URL` (default `http://localhost:8080`)
- Request interceptor: injects `Authorization: Bearer {token}` from `localStorage.getItem('tb_token')`
- Response interceptor: on 401, clears `tb_token` and redirects to `/auth/login`

Backend response bodies are unwrapped by Axios (`const { data } = await api.call()`). Backend DTOs are returned flat — there is no nested `data.data` wrapper.

**PDF download** uses native `fetch` (not Axios) to handle binary blob response:
```typescript
itineraryApi.downloadPdf(tripId) // creates <a> element, triggers browser download
```

---

## Design System

### Theme: Warm — India-first travel aesthetic

The UI uses a warm amber/orange/teal palette. Cold blue is no longer the primary colour. All styling must use **Tailwind CSS classes or SCSS modules** — no inline `style={{}}` props anywhere.

**Tailwind custom tokens** (defined in `tailwind.config.ts`):

| Family | Usage |
|---|---|
| `sand-*` | Page backgrounds, card fills (`sand-50` = #FFFBF5) |
| `ember-*` | Primary CTAs, badges, highlights (`ember-500` = #F97316) |
| `ocean-*` | Secondary/teal accent (`ocean-600` = #0D9488) |
| `forest-*` | Success states, active indicators |
| `gold-*` | Star ratings, premium highlights |
| `space/electric/violet` | Legacy — keep for backward compat, avoid in new code |

New shadows: `shadow-warm-glow`, `shadow-amber-glow`, `shadow-teal-glow`, `shadow-hero-card`

New animations: `animate-fade-slide-up`, `animate-hero-pan`, `animate-marquee`

New gradients: `bg-warm-gradient`, `bg-hero-overlay`, `bg-card-warm`

**CSS variables** (defined in `globals.css` `:root`):
```css
--color-bg: #FFFBF5          /* warm cream page bg */
--color-bg-subtle: #FFF7ED
--color-primary: #F97316     /* ember orange */
--color-accent: #0D9488      /* ocean teal */
--color-gold: #F59E0B
--color-text-primary: #1C1410
--color-text-secondary: #78350F
```

**Utility classes** (defined in `globals.css`):
- `.btn-warm` — orange gradient CTA button
- `.btn-teal` — teal CTA button
- `.glass-warm` — warm glassmorphism (`bg-white/15 backdrop-blur-xl border border-white/30`)
- `.text-warm-gradient` — amber-to-orange gradient text
- `.destination-tag` — amber pill tag
- `.card` — `bg-sand-50 border-amber-100` card
- `.btn-primary` — `bg-orange-500 hover:bg-orange-600` (updated from blue)
- `.input-field` — `focus:ring-amber-500 focus:border-amber-400` (updated from blue)
- `.shimmer` — warm amber shimmer skeleton
- `.glass`, `.glass-strong`, `.text-gradient`, `.text-gradient-gold` — legacy, preserved

**SCSS modules** (`src/styles/landing.module.scss`):
- `.heroSection`, `.heroBg`, `.heroOverlay` — full-screen hero layout
- `.glassCard`, `.glassCardDark` — glassmorphism utilities
- `.destinationCard`, `.destinationCardImg`, `.worldCard` — photo cards with hover
- `.iconAmber`, `.iconTeal`, `.iconOrange` — gradient icon backgrounds
- `.ctaBg` — orange→teal CTA section gradient
- `.chipScroll` — scrollbar-hidden horizontal scroll container
- `.heroHeadline` — responsive clamp font size
- `.shimmerText` — shimmer keyframe on amber gradient text

**Framer Motion patterns** used throughout:
- `AnimatePresence mode="wait"` for swapping form ↔ loading states
- `initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}` for page sections
- `whileHover={{ scale: 1.03, y: -4 }} whileTap={{ scale: 0.98 }}` on destination cards
- `whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}` on interactive buttons
- Spring animations for success states (e.g., payment success)

### Landing Page (`src/app/page.tsx`)

India-first travel landing page. Key sections:
1. **Hero** — full-screen cycling backgrounds (Goa → Manali → Kerala → Rajasthan → Ladakh) via `AnimatePresence`, 5s auto-advance, matching headline per slide, orange CTA, quick-chip row
2. **Destination ticker** — infinite marquee strip of 16 destinations
3. **Discover India** — 6 photo cards (Goa, Manali, Jaipur, Kerala, Leh-Ladakh, Hampi) each linking to `/plan?to={name}`
4. **How it works** — 3-step section
5. **Features** — 6 feature cards
6. **Beyond Borders** — 4 world destination cards (Bali, Paris, Dubai, Tokyo) each linking to `/plan?to={name}`
7. **Stats strip**, **CTA section**, **Footer**

All destination card links use `href={/plan?to=${encodeURIComponent(dest.name)}}` so clicking a card takes the user directly to the plan page with destination pre-filled.

### TripForm UX (`src/components/planning/TripForm.tsx`)

Props: `onPlanStart`, `initialDestination?`, `initialOrigin?`

**Geolocation**: Auto-triggered on mount via `navigator.geolocation.getCurrentPosition()`. Reverse-geocodes via Nominatim (`nominatim.openstreetmap.org/reverse`) with `Accept-Language: en` to always return English city names. Silently fails on denial. The `📍` button re-triggers manually. Only runs if `initialOrigin` is not provided.

**Destination suggestions**: Dropdown on "To" field focus showing India destinations first (labelled 🇮🇳) then World destinations (🌍). Filters live as user types. Uses `onMouseDown + e.preventDefault()` to prevent blur-before-click race.

**Destination emoji badge**: Animated emoji next to "To" label — 🏖️ beach, 🏔️ mountain, 🛕 heritage, 🏙️ city.

**Sign-in gate**: Planning requires an account (backend `/api/v1/trips` needs JWT). When `!token` on submit, `SignInModal` appears with contextual message: *"Sign in to plan your trip to {destination}"*. After sign-in, `doSubmit()` runs automatically.

### Plan Page URL Params (`src/app/plan/page.tsx`)

Server component that reads `searchParams.to` and `searchParams.from`, decodes them, and passes as `initialDestination` / `initialOrigin` to `PlanView` → `TripForm`. This is how destination card clicks flow into a pre-filled form.

---

## Backend Error Responses

`GlobalExceptionHandler` normalizes all errors to:
```json
{ "status": 400, "error": "Bad Request", "message": "...", "timestamp": "..." }
```

| Exception | HTTP Status |
|---|---|
| `MethodArgumentNotValidException` | 400 — includes field-level `details` map |
| `IllegalArgumentException` | 400 |
| `NoSuchElementException` / `ResourceNotFoundException` | 404 |
| `AccessDeniedException` | 403 |
| `BadCredentialsException` | 401 |
| Unhandled `Exception` | 500 |

---

## Nginx Configuration

`infra/nginx/conf.d/travelbuddy.conf` has SSE-specific settings — **critical**:
```nginx
location /api/v1/stream/ {
    proxy_buffering off;          # must be off for SSE
    proxy_cache off;
    proxy_read_timeout 300s;      # keep connection alive for long plans
    proxy_http_version 1.1;
    chunked_transfer_encoding on;
}
```

`infra/nginx/nginx.conf` defines rate-limit zones:
- `api`: 30 req/min per IP
- `auth`: 10 req/min per IP
- `stream`: 5 connections per IP

---

## Environment Variables Reference

Copy `.env.example` to `.env` in the project root. Required:

| Variable | Used by | Notes |
|---|---|---|
| `ANTHROPIC_API_KEY` | agents | Required for all AI functionality |
| `AMADEUS_CLIENT_ID` + `AMADEUS_CLIENT_SECRET` | agents | Free test env at developers.amadeus.com |
| `AMADEUS_BASE_URL` | agents | Default: `https://test.api.amadeus.com` |
| `GOOGLE_MAPS_API_KEY` | agents + frontend | Enable Maps JS API, Places API, Directions API, Geocoding API |
| `TAVILY_API_KEY` | agents | 1000 free req/month |
| `JWT_SECRET` | backend | Minimum 32 chars |
| `RAZORPAY_KEY_ID` + `RAZORPAY_KEY_SECRET` | backend | Use `rzp_test_` keys in dev |
| `RAZORPAY_WEBHOOK_SECRET` | backend | Webhook signature verification |
| `MYSQL_ROOT_PASSWORD` + `MYSQL_PASSWORD` | backend + MySQL | DB credentials |
| `NEXT_PUBLIC_API_URL` | frontend | `http://localhost:8080` in dev |

`VIATOR_API_KEY` is optional — `AttractionsAgent` falls back to Google Places.

---

## Key Non-Obvious Behaviors

**SSE authentication**: `EventSource` cannot set custom headers. `JwtAuthFilter` therefore also checks `request.getParameter("token")`. The frontend `useAgentStream` hook always appends `?token={jwt}` to the SSE URL.

**Lazy-load guard in Redis**: `SseRelayService.buildTripMap()` manually extracts all needed Trip fields into a plain `Map<String, Object>` before writing to Redis, to prevent `LazyInitializationException` when serializing the JPA entity (which has a `LAZY` User association).

**Agent result caching within a session**: `OrchestratorAgent._results_cache` is an in-memory dict scoped to one `run_stream()` call. When Claude calls `build_itinerary`, the orchestrator automatically enriches the tool input with `flights` and `hotels` from the cache. Same for `calculate_budget` (gets `flights`, `hotels`, `attractions`). This wiring is in `_dispatch_tool()`.

**Subscription grace period**: Saved itineraries get `expiresAt = subscriptionExpiry + 30 days`. The `@Scheduled` job at 2 AM daily marks items `accessible=false` once past `expiresAt`. Items remain in the DB permanently (not deleted); `accessible` is the visibility flag.

**Trip status is never auto-updated**: `Trip.status` starts as `"PLANNING"` and stays there. It was designed for future states (`"BOOKED"`, `"COMPLETED"`) but none are implemented yet.

**`(auth)` route group**: The files at `src/app/(auth)/login/page.tsx` produce routes at `/login` and `/register`. Copies also exist at `src/app/auth/login/page.tsx` producing `/auth/login` and `/auth/register` — these are the canonical URLs used by all internal navigation links. The `(auth)` group pages are legacy duplicates.

**Pre-filled planning flow**: Destination cards on the landing page link to `/plan?to=Goa`. `src/app/plan/page.tsx` is a server component reading `searchParams`; it passes `initialDestination` and `initialOrigin` down to `PlanView` → `TripForm`. `TripForm` initialises its state with these props and skips geolocation if `initialOrigin` is provided.

**Geolocation on mount**: `TripForm` calls `navigator.geolocation.getCurrentPosition()` automatically on first render (not just on button click). Uses OpenStreetMap Nominatim for free reverse geocoding — no API key required. Only runs when `initialOrigin` is absent.

**No inline styles rule**: All frontend components use only Tailwind CSS classes or SCSS module classes. Never add `style={{}}` props. Dynamic values that Tailwind can't express (complex keyframes, `clamp()` font sizes, multi-stop gradients) belong in `src/styles/landing.module.scss` or a new `*.module.scss` file.

**Pricing is never shown upfront**: There is no `/pricing` link in the nav or landing page. `UpgradeModal` is the only entry point to payment — it opens inline when a free user clicks "Download PDF" or "Save Itinerary". `SignInModal` opens inline when an unauthenticated user tries to submit the trip form or perform a gated action. Neither modal navigates away from the current page.

**`sass` package required**: `src/styles/*.module.scss` files need the `sass` npm package. It is listed in `package.json`. The Dart Sass "legacy JS API" deprecation warning in the build output is harmless — Next.js 15 will resolve it in a future release.

**Amadeus test env**: The default `AMADEUS_BASE_URL` is the sandbox. Sandbox flights have synthetic data and placeholder prices. Label prices as "Estimated" in any user-facing copy.

**Hotel two-phase search**: `HotelAgent` first calls `search_hotels_by_city()` to get up to 50 hotel IDs, then calls `search_hotel_offers()` with the first 10 IDs (Amadeus limits per-request). `bestRateOnly=true` means only the first rate per hotel is returned.

---

## PDF Generation (iText7)

`PdfService` uses iText7 (kernel, layout, io — v8.0.4). Structure:
1. A4 document with margins
2. Branded header (TravelBuddy, generation date)
3. Trip summary table (from/to, dates, travellers, budget)
4. Day-by-day sections — each `ItineraryBlock` becomes a colored row:
   - `TRANSPORT` → blue, `ACCOMMODATION` → purple, `MEAL` → green, `ATTRACTION` → orange
5. Footer (disclaimer text)

The `Itinerary` entity stores `rawJson` (full Claude output) and parsed `ItineraryBlock` rows. PDF uses the parsed blocks. Ensure `ItineraryBlock` rows are populated before calling `PdfService` — if blocks list is empty, the PDF will have headers but no content.

---

## CI/CD

`.github/workflows/ci.yml`:
1. **Agents job**: `pip install`, `ruff check`, `pytest`
2. **Backend job**: `./mvnw verify`
3. **Frontend job**: `npm ci`, `npm run build`
4. **Docker push** (main branch only): builds all images, pushes to Docker Hub
5. **Deploy** (main branch only): SSH to production, `docker compose pull && docker compose up -d`

Secrets required in GitHub: `DOCKER_USERNAME`, `DOCKER_TOKEN`, `SSH_HOST`, `SSH_USER`, `SSH_KEY`, and all `.env` variables.

---

## Subscription Pricing

Configured in `application.yml`:
```yaml
subscription:
  monthly-price-inr: 29900   # ₹299.00 (in paise)
  yearly-price-inr: 99900    # ₹999.00 (in paise)
  saved-itinerary-grace-days: 30
```

Razorpay amounts are always in **paise** (smallest currency unit). ₹299 = 29900 paise.

---

## Future Work (from plan)

- Phase 2: Hotel ↔ flight interconnection (flight arrival time updates hotel check-in)
- Phase 3: Full itinerary timeline UI (`ItineraryTimeline.tsx`), `AlternativesDrawer.tsx`
- Phase 4: Multi-modal transport (`TransportAgent` + Rome2rio), interactive map (`TripMap.tsx`), `BudgetEstimator` chart
- Phase 5: Tavily live price verification, booking redirect page, trip history page
