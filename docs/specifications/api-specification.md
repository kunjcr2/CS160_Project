# API Specification

The backend is a FastAPI application (`Dev/Backend/app/main.py`). Run it locally and open **<http://127.0.0.1:5000/docs>** for the live OpenAPI page — that page is the authoritative contract with the frontend. This document summarizes the routes on `main` and the rules every route follows.

- Base path: `/api/v1` (health is `/api/health`).
- Auth: `Authorization: Bearer <access token>` on every route except health, register, login, refresh and pair. The refresh token travels in an `HttpOnly` cookie.
- Errors: JSON `{"detail": ...}`. Data the caller may not see → `404`. Wrong role → `403`. Rate limit → `429` with `Retry-After`.

## Two design rules

1. **Nothing that changes the outside world has its own route.** Booking, cancelling, rescheduling, refills, care messages and help requests are all *proposed* as a pending action and executed only by `POST /actions/{id}/confirm`. One confirmation path for every feature means confirmation cannot be bypassed.
2. **React never talks to PostgreSQL or OpenAI.** All AI and speech calls go through the backend, which holds the API key.

## Routes

### Health
| Method | Path | Description |
|---|---|---|
| GET | `/api/health` | Liveness check |

### Auth (`/api/v1/auth`)
| Method | Path | Who | Description |
|---|---|---|---|
| POST | `/auth/register` | public (rate-limited) | Create a caregiver account |
| POST | `/auth/login` | public (rate-limited) | Email + password → access token + refresh cookie |
| POST | `/auth/refresh` | refresh cookie | Rotate refresh token, return a new access token |
| POST | `/auth/logout` | signed in | Revoke the current session |
| POST | `/auth/pairing-codes` | caregiver with `profile:manage` | Create a one-time pairing code (15 min) for an older adult |
| POST | `/auth/pair` | public (rate-limited) | Redeem a pairing code → older adult's device session |

### Users, older adults, consent
| Method | Path | Description |
|---|---|---|
| GET | `/users/me` | Current user's profile |
| GET | `/older-adults` | Older adults the caregiver has a grant for |
| POST | `/older-adults` | Caregiver creates an older-adult profile + `profile:manage` grant |
| GET | `/consents` | Consent grants involving the caller |
| DELETE | `/consents/{id}` | Revoke a grant |

### Actions — the confirmation pipeline
| Method | Path | Description |
|---|---|---|
| POST | `/actions` | Propose an action (`action_type` + `payload`). Never executes. |
| GET | `/actions/pending` | The caller's current proposed action, if any |
| POST | `/actions/{id}/confirm` | Execute it (idempotent; owner only; before expiry) |
| POST | `/actions/{id}/cancel` | Decline it |

Registered `action_type`s (one Command class each, `app/model/commands/`):

| action_type | Payload (main fields) | Reversible |
|---|---|---|
| `book_appointment` | `slot_id` | — |
| `cancel_appointment` | `appointment_id` | — |
| `reschedule_appointment` | `appointment_id`, `slot_id` (same doctor) | — |
| `request_refill` | `older_adult_id`, `medication_id` **or** `medication_name` | No |
| `send_care_message` | `older_adult_id`, `provider_id`, `body` | No |
| `request_help` | `older_adult_id`, `summary` (≤ 300), `reason` | No |

### Appointments (PB-01)
| Method | Path | Description |
|---|---|---|
| GET | `/providers` | Doctors from the mock provider |
| GET | `/slots?provider_id&from&to` | Free slots (max 3 presented per turn by the assistant) |
| GET | `/appointments` | Caller's appointments |
| GET | `/appointments/{id}` | One appointment (owner only) |

### Reminders and notifications (PB-02, PB-03)
| Method | Path | Description |
|---|---|---|
| GET | `/notifications` | Appointment and medication reminders due in the last 12 h with current status. Frontend polls every 15–30 s. |
| POST | `/appointment-reminders/{id}/acknowledge` | "OK" on an appointment reminder |
| GET | `/older-adults/{id}/medications` | Medication list (`medications:read`) |
| POST | `/older-adults/{id}/medications` | Add a medication + schedule (`medications:manage`); doses generated immediately |
| GET | `/older-adults/{id}/medication-reminders?date=` | Doses for a local date (default today) |
| POST | `/medication-reminders/{id}/taken` | Older adult only; `409 too_early` if > 1 h before the dose |
| POST | `/medication-reminders/{id}/missed` | Older adult only |

### Refills, messages, assistance (PB-04, PB-07, PB-06)
| Method | Path | Description |
|---|---|---|
| GET | `/older-adults/{id}/refills` | Refill requests with status refreshed from the mock pharmacy |
| GET | `/older-adults/{id}/messages` | Sent care-team messages, newest first |
| GET | `/assistance/queue` | Support agent/admin: unresolved help requests, oldest first |
| PATCH | `/assistance/{id}` | Support agent: `{"status": "in_progress" \| "resolved"}`; `409` if already taken |

### AI and speech (`/api/v1/ai`)
| Method | Path | Used by | Description |
|---|---|---|---|
| POST | `/ai/chat` | React app | `{text, history[]}` → assistant reply. The model has one `care` tool that can read records (providers, slots, appointments, medications, doses, messages, refills, notifications), answer a reminder, or **propose** an action. The emergency keyword guardrail runs first. The prompt also allows general Medicare facts with official links, never plan-specific coverage. |
| POST | `/ai/transcribe` | React app (mic) | Audio upload (`audio/webm;codecs=opus`, wav, …) → transcript (OpenAI speech-to-text) |
| POST | `/ai/tts` | React app ("Read replies aloud") | Text → audio (OpenAI TTS) |
| POST | `/ai/process` | tests / tools | Text → reply + optional proposal (orchestrator path, `FAKE_AI` supported) |
| POST | `/ai/voice` | tests / tools | Audio → transcript + reply text + reply audio |

More detail on the voice and LLM payloads: [`Dev/Backend/docs/`](../../Dev/Backend/docs/) (`speech-api.md`, `conversation-voice.md`, `llm-response-v1.md`, `voice-response-v1.md`).

## Configuration

All settings come from environment variables / `.env` (`Dev/Backend/app/config.py`, template in `.env.example`). Notable ones: `DATABASE_URL`, `FAKE_AI`, `OPENAI_API_KEY`, `OPENAI_MODEL`, `OPENAI_STT_MODEL`, `OPENAI_TTS_MODEL`, `MOCK_PROVIDER_LATENCY_MS`, `MOCK_PROVIDER_FAILURE_RATE`, plus token, pairing-code, pending-action and medication re-prompt timings.
