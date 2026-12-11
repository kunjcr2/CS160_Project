# System Architecture

Care Companion is a three-tier web application — React frontend, Python/FastAPI backend, PostgreSQL — with OpenAI for speech and language, and mock adapters in place of real healthcare systems. The backend follows **Model-View-Controller** and isolates every external system behind an adapter interface.

Related: [sequence diagrams](sequence-diagrams.md) · [data model](data-model.md) · [API specification](../specifications/api-specification.md) · full rationale in [`plan.md`](../../plan.md) §3–§4, §11.

---

## 1. Technology stack

| Layer | Technology | Notes |
|---|---|---|
| Frontend | React 19 + Vite 8, `lucide-react` icons, `react-markdown` + `remark-gfm` for assistant replies | Conversation screen, reminders panel, "My care" task area, large-type mode, mic + audio playback. Exact versions pinned. |
| Backend | Python 3.12+, FastAPI, Uvicorn | Thin controllers, rich model, adapters. Auto-generated `/docs`. |
| Persistence | PostgreSQL, SQLAlchemy 2.1, psycopg 3, Alembic | Schema only through Alembic migrations. Statuses are text + CHECK constraints. |
| Auth | argon2-cffi, PyJWT | Short-lived JWT access tokens; hashed, rotating refresh tokens in `HttpOnly` cookies. |
| AI | OpenAI API (chat with tool calling) | Model name from config (`OPENAI_MODEL`). `FAKE_AI=true` for tests and offline work. |
| Speech | OpenAI speech-to-text and TTS | `OPENAI_STT_MODEL`, `OPENAI_TTS_MODEL` in config. |
| Healthcare services | Mock adapters | FHIR-shaped provider (Practitioner / Slot / Appointment), mock pharmacy, mock care-team messaging. Configurable latency and failure rate. |
| Background work | DB-polling reminder worker | `FOR UPDATE SKIP LOCKED`; no Redis or queue. |
| Testing | pytest (+ TestClient), Node test runner, Playwright | Separate `voice_assistant_test` database. |
| Tooling | Git + GitHub (PRs), ruff, Google Sheets (backlog) | No Docker. |

## 2. High-level block diagram

```mermaid
flowchart TB
    subgraph Client["Browser"]
        U([Older adult / Caregiver / Support agent])
        FE["React frontend<br/>(Vite)"]
        U -- "voice, taps, text" --> FE
    end

    subgraph Server["FastAPI backend"]
        C["Controllers<br/>(REST routes, conversation controller)"]
        M["Model<br/>(services · commands · events · repositories)"]
        V["Server views<br/>(schemas, messages.py, formatting)"]
        A["Adapters<br/>(llm · speech · healthcare · pharmacy · messaging)"]
        W["Reminder worker"]
        C --> M
        C --> V
        M --> A
        W --> M
    end

    DB[("PostgreSQL")]
    OAI["OpenAI<br/>chat · speech-to-text · TTS"]
    MOCK["Mock healthcare services<br/>provider · pharmacy · care messaging"]

    FE -- "HTTPS / JSON + audio<br/>/api/v1" --> C
    M --> DB
    W --> DB
    A --> OAI
    A --> MOCK
```

## 3. Component diagram

```mermaid
flowchart LR
    subgraph Frontend["Dev/Frontend/src"]
        direction TB
        FV["views/components<br/>CarePanel · Appointments · CareRequests ·<br/>MessageDoctor · MedicareInfo · ConfirmationCard ·<br/>MarkdownReply · ReminderBanner · SupportQueue ·<br/>CaregiverWorkspace · SignIn"]
        FC["controllers (hooks)<br/>useConversation · useVoice ·<br/>useNotifications · useCareRecords"]
        FM["models<br/>api · requestApi · authLock · reminders ·<br/>careMessages · careRequests · dates · demo"]
        FV --> FC --> FM
    end

    subgraph Backend["Dev/Backend/app"]
        direction TB
        CT["controllers<br/>auth · users · older_adults · consents ·<br/>actions · appointments · medications ·<br/>notifications · refills · messages ·<br/>assistance · speech · conversation/*"]
        SV["model/services<br/>action · appointment · reminders ·<br/>medication · refill · assistance ·<br/>auth · consent · notifications"]
        CM["model/commands<br/>BookAppointment · CancelAppointment ·<br/>RescheduleAppointment · RequestRefill ·<br/>SendCareMessage · RequestHelp"]
        EV["model/events + subscribers<br/>AppointmentBooked/Cancelled/Rescheduled →<br/>reminder_scheduler"]
        RP["model/repositories + entities"]
        GR["model/guardrail · permissions ·<br/>security · rate_limit"]
        AD["adapters<br/>llm · speech · healthcare ·<br/>pharmacy · messaging"]
        WK["workers/reminders"]
        CT --> SV
        CT --> GR
        SV --> CM
        SV --> EV
        SV --> RP
        CM --> AD
        WK --> SV
    end

    FM -- "REST /api/v1" --> CT
    RP --> PG[("PostgreSQL")]
    AD --> EXT["OpenAI / mock services"]
```

## 4. MVC split

| MVC part | Where | Responsibility |
|---|---|---|
| **View** | React `src/views/` + server `app/views/` | What the user sees and hears. Server side: response schemas, every user-facing sentence (`views/messages.py`), formatting. |
| **Controller** | React `src/controllers/` hooks + FastAPI `app/controllers/` | Parse input, identify the caller, call **one** model operation, choose a view. The conversation controller turns an utterance into model calls — and may only *propose*. |
| **Model** | `app/model/` + PostgreSQL | Entities, services, commands, events, repositories, permission rules. **The only place actions execute.** |
| **Adapters** | `app/adapters/` | Interfaces + implementations for OpenAI and the mock healthcare/pharmacy/messaging services. Swappable without touching the model. |

**Golden rule: the AI never executes anything.** The language model can read records and *propose* an action; the model layer validates the proposal against the database and the user's permissions, stores it as a pending action, and waits for the user's explicit confirmation.

## 5. Design patterns

| Pattern | Where | Requirement it serves |
|---|---|---|
| **Command** | `model/commands/*` — one class per action type, registered in `registry.py`; `pending_actions` is a persisted command queue | Confirmation, idempotency, audit, future undo. New feature = one new Command class (Open-Closed). |
| **Template Method** | `ActionService.confirm()`: ownership → expiry → revalidate → execute → record → publish | No feature can skip or reorder confirmation steps. |
| **Observer** | `model/events.py` `EventPublisher`; `subscribers/reminder_scheduler` reacts to appointment events | Reminders follow bookings without the booking code knowing about reminders. |
| **Strategy + Factory** | `LanguageModel`, `SpeechToText`, `TextToSpeech`, `HealthcareProvider`, `PharmacyProvider`, `CareMessagingProvider` interfaces with OpenAI / Fake / Mock implementations chosen from config | `FAKE_AI` mode, mock services, swappable providers. |
| **Adapter** | Mock provider maps FHIR-shaped resources to domain objects | A real FHIR integration can replace it later. |
| **Composite** | React component tree | Large, accessible screens built from small reusable parts. |

## 6. Key runtime behaviours

- **Confirmation pipeline.** Every outside-world change: propose → `pending_actions` row (one per user, 5-minute expiry, idempotency key) → confirm in one transaction with row lock → execute command → publish event. Adapter failures roll back via savepoints.
- **Reminders.** The worker polls due `appointment_reminders` / `medication_reminders` with `FOR UPDATE SKIP LOCKED`, marks them sent, re-prompts medication doses once (30 min) and marks them missed (60 min). The frontend polls `GET /notifications` every 15–30 s.
- **Time zones.** All timestamps are UTC `timestamptz`; schedules are stored as local time + the user's IANA zone so reminders survive daylight-saving changes.
- **Voice.** The browser records audio → `/ai/transcribe` → transcript submitted to `/ai/chat` → reply text shown and, if "Read replies aloud" is on, fetched from `/ai/tts` and played.
- **Safety.** An emergency keyword guardrail runs before the AI and before sending messages/help requests, returning a fixed "call 911" response.
- **Abuse protection.** Per-IP rate limits on login, register and pair (in-memory; per process).

## 7. Deployment view (prototype)

```mermaid
flowchart LR
    subgraph Dev["Developer / demo machine"]
        B["Browser<br/>127.0.0.1:5173"] --> V["Vite dev server"]
        B --> API["Uvicorn + FastAPI<br/>127.0.0.1:5000"]
        API --> PG[("Local PostgreSQL<br/>voice_assistant")]
        API -. "RUN_REMINDER_WORKER" .-> WK["Reminder worker"]
    end
    API -- "HTTPS" --> OAI["OpenAI API"]
```

The prototype runs locally (see [`Dev/README.md`](../../Dev/README.md) and [`DEMO_GUIDE.md`](../../DEMO_GUIDE.md)). Hosting is an open decision; nothing in the design depends on a specific host.

## 8. Known limitations

- Mock provider and pharmacy keep bookings/refill state in memory (single process); the database is the source of truth after a restart.
- Rate limiting is in-memory and per process.
- English only (multilingual is a stretch goal; the code is prepared for it).
- No undo endpoint yet; commands carry a `reversible` flag for it.
