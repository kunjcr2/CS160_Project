# Backend

FastAPI backend for the Voice Assistant for Older Adults, organized as MVC (see `plan.md` §4 and §11).

## Prerequisites

- Python 3.12 or newer (everyone on the team uses the same minor version)
- PostgreSQL running locally (no Docker), with `psql`

## 1. Create the databases (once)

```sql
-- in psql as the postgres superuser
CREATE USER cs160 WITH PASSWORD 'choose-a-password';
CREATE DATABASE voice_assistant OWNER cs160;
CREATE DATABASE voice_assistant_test OWNER cs160;
```

## 2. Set up the environment (once)

macOS / Linux:

```bash
cd Dev/Backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env        # then edit .env with your password
```

Windows PowerShell:

```powershell
cd Dev/Backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
Copy-Item .env.example .env   # then edit .env with your password
```

Never commit `.env`. It is in `.gitignore`.

## 3. Apply database migrations

```bash
alembic upgrade head
```

Schema changes only through Alembic (plan §25, rule 14). After changing a model in `app/model/entities/`:

```bash
alembic revision --autogenerate -m "describe the change"
# read the generated file in alembic/versions/ before applying it
alembic upgrade head
```

## 3b. Add demo data (Margaret's story)

```bash
python -m scripts.seed
```

Creates 3 mock doctors, Margaret (older adult), her son Daniel (caregiver, `daniel.lee@example.com`), and a support agent (`riley.chen@example.com`). The demo password is `DEMO_PASSWORD` in `scripts/seed.py`. Safe to run many times. Mock data only, never real patients.

To sign in as Margaret through the frontend's pairing-code screen, generate a fresh
one-time code after seeding:

```bash
python -m scripts.demo_pairing_code
```

The code expires after 15 minutes. Running the command again invalidates the
previous unused code. This helper is for the seeded local demo only.

On the Windows demo machine, `scripts/start_windows_demo.ps1` starts the isolated
PostgreSQL cluster, applies migrations, and runs FastAPI on port 5000. It reads
the OpenAI key from the ignored `.env` file even if an older Windows environment
variable is still set. From `Dev/Backend`, run:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/start_windows_demo.ps1
```

The frontend uses the real API when `Dev/Frontend/.env.local` contains
`VITE_DATA_MODE=live`. Start Vite from `Dev/Frontend` with `npm run dev`.

The mock doctor's office can be made slow or broken for testing with `MOCK_PROVIDER_LATENCY_MS` and `MOCK_PROVIDER_FAILURE_RATE` in `.env` (see `.env.example`).

## 4. Run the server

```bash
uvicorn app.main:app --reload --port 5000
```

- Health check: <http://127.0.0.1:5000/api/health>
- Interactive API docs (the API contract): <http://127.0.0.1:5000/docs>

### Reminder worker

Reminders are sent by a background worker (plan §6.3). Either run it in a second terminal:

```bash
python -m app.workers.reminders
```

or set `RUN_REMINDER_WORKER=true` in `.env` to run it inside the server process. Running both is
safe: each reminder is still sent only once.

### Trying the API

Sign in with `POST /api/v1/auth/login` (e.g. as the seeded caregiver) or redeem a pairing code
with `POST /api/v1/auth/pair` (an older adult's device), then send
`Authorization: Bearer <access_token>` with every request.

Booking flow: `GET /api/v1/providers?name=Dr. Ruiz` → `GET /api/v1/slots?provider_id=...` →
`POST /api/v1/actions` with `{"action_type": "book_appointment", "payload": {"slot_id": "..."}}` →
read `summary_text` back → `POST /api/v1/actions/{id}/confirm`. The frontend polls
`GET /api/v1/notifications` for reminders.

## 5. Test and lint

Tests run against the `voice_assistant_test` database (`TEST_DATABASE_URL` in `.env`), so
PostgreSQL must be running. The tests run the migrations themselves and empty the tables after
each test; your development database is never touched.

```bash
pytest
ruff check .
ruff format .
```

## Project structure (MVC)

```text
app/
├── main.py           # FastAPI app + composition root
├── config.py         # settings from .env
├── db.py             # engine + session
├── controllers/      # CONTROLLER: thin routers (conversation/ = orchestrator + dialog states)
├── views/            # server VIEW: schemas/, messages.py (all user-facing text)
├── model/            # MODEL: entities/, commands/, services/, subscribers/, repositories/
├── adapters/         # external systems behind interfaces: healthcare/, llm/, speech/
└── workers/          # reminder worker
alembic/              # migrations
scripts/seed.py       # demo data (Margaret)
tests/
```


### Conversational demo

Set `FAKE_AI=false` and a working `OPENAI_API_KEY` in the backend `.env`, then restart the backend. Live chat uses authenticated `/api/v1/ai/chat`, retains the last 60 turns in the browser, and reads real care records before preparing confirmations. The older adult can book/cancel/reschedule appointments, review medications and doses, record taken/missed doses, request refills, message doctors, and request human help. Manual controls remain available. Say ?confirm? or ?cancel? for pending actions.

Microphone recording requires localhost or HTTPS and browser microphone permission. Stop recording to submit the transcript automatically. Replies play automatically; the playback toggle and individual Play controls remain available. Browser autoplay restrictions can require a manual Play click. Healthcare, messaging and pharmacy adapters may still be mock demo services; a saved app action is not a real external booking or delivery.
