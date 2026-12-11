# Data Model

Generated from the SQLAlchemy entities in `Dev/Backend/app/model/entities/` and the Alembic migrations in `Dev/Backend/alembic/versions/`. The migrations are the source of truth for the schema; update this page when a migration changes a table.

**Conventions:** every table has `id` (UUID), `created_at`, `updated_at`. Timestamps are `timestamptz` in UTC. Statuses are `text` columns with CHECK constraints (not ENUMs). Business rules are enforced by the database where possible (partial unique indexes below).

## Entity-relationship diagram

```mermaid
erDiagram
    users ||--o{ sessions : "signs in with"
    users ||--o{ pairing_codes : "older adult paired by"
    users ||--o{ consent_grants : "older adult grants"
    users ||--o{ consent_grants : "caregiver receives"
    users ||--o{ appointments : books
    providers ||--o{ appointments : "is seen at"
    appointments ||--o{ appointment_reminders : has
    users ||--o{ medications : takes
    medications ||--o{ medication_schedules : "scheduled by"
    medication_schedules ||--o{ medication_reminders : "generates doses"
    medications ||--o{ refill_requests : "refilled by"
    users ||--o{ refill_requests : "requests"
    users ||--o{ messages : "sends / about"
    providers ||--o{ messages : receives
    users ||--o{ assistance_requests : "asks for help"
    users ||--o{ pending_actions : proposes

    users {
        uuid id PK
        text role "older_adult | caregiver | support_agent | admin"
        text email "nullable for older adults"
        text password_hash "nullable"
        text display_name
        text preferred_name
        text preferred_language
        text timezone "IANA zone"
        float speech_rate
    }
    sessions {
        uuid id PK
        uuid user_id FK
        text refresh_token_hash
        text device_label
        timestamptz expires_at
        timestamptz revoked_at
    }
    pairing_codes {
        uuid id PK
        text code_hash
        uuid older_adult_id FK
        uuid created_by FK
        timestamptz expires_at
        timestamptz used_at
    }
    consent_grants {
        uuid id PK
        uuid older_adult_id FK
        uuid caregiver_id FK
        text_array scopes "never includes transcripts"
        timestamptz revoked_at
    }
    providers {
        uuid id PK
        text name
        text specialty
        text location
        text phone
        text external_ref UK
    }
    appointments {
        uuid id PK
        uuid user_id FK
        uuid provider_id FK
        timestamptz starts_at
        timestamptz ends_at
        text location
        text status "booked | cancelled | completed"
        text external_ref
    }
    appointment_reminders {
        uuid id PK
        uuid appointment_id FK
        uuid user_id FK
        text kind "day_before | morning_of | hour_before"
        timestamptz due_at
        text status
        int attempts
        timestamptz sent_at
    }
    medications {
        uuid id PK
        uuid user_id FK
        text name
        text dosage
        text instructions
        int refills_remaining ">= 0"
        timestamptz stopped_at
    }
    medication_schedules {
        uuid id PK
        uuid medication_id FK
        time time_of_day "local time"
        smallint_array days_of_week "0 = Mon"
    }
    medication_reminders {
        uuid id PK
        uuid schedule_id FK
        uuid user_id FK
        timestamptz due_at
        text status
        int attempts
        timestamptz sent_at
        timestamptz confirmed_at
    }
    refill_requests {
        uuid id PK
        uuid user_id FK
        uuid requested_by FK
        uuid medication_id FK
        text status "requested | in_progress | ready"
        text external_ref
    }
    messages {
        uuid id PK
        uuid sender_id FK
        uuid older_adult_id FK
        uuid provider_id FK
        text body
        text status "sent | failed"
        text external_ref
    }
    assistance_requests {
        uuid id PK
        uuid user_id FK
        uuid requested_by FK
        text reason "user_request | repeated_failures"
        text summary "<= 300 chars"
        text status "open | in_progress | resolved"
        uuid assigned_to FK
        timestamptz resolved_at
    }
    pending_actions {
        uuid id PK
        uuid user_id FK
        text action_type
        jsonb payload
        text summary_text
        text status "proposed | confirmed | executed | failed | cancelled | expired | undone"
        text idempotency_key UK
        timestamptz expires_at
        jsonb result
    }
```

## Rules enforced by the database

| Table | Constraint | Rule |
|---|---|---|
| `appointments` | unique `(provider_id, starts_at) WHERE status = 'booked'` | No double-booking |
| `appointment_reminders` | unique `(appointment_id, kind)` | No duplicate reminders |
| `medication_reminders` | unique `(schedule_id, due_at)` | Doses never duplicated |
| `pending_actions` | unique `user_id WHERE status = 'proposed'` | One open proposal per user |
| `pending_actions` | unique `idempotency_key` | Confirm executes once |
| `refill_requests` | unique `medication_id WHERE status IN ('requested','in_progress')` | One open refill per medicine |
| `assistance_requests` | unique `user_id WHERE status IN ('open','in_progress')` | One unresolved help request per older adult |
| `consent_grants` | one active grant per (older adult, caregiver) | No duplicate grants |
| `medications` | `refills_remaining >= 0` | — |

## Class diagram (model layer)

```mermaid
classDiagram
    class ActionCommand {
        <<abstract>>
        +action_type: str
        +reversible: bool
        +summary() str
        +revalidate()
        +execute() dict
        +undo()
    }
    ActionCommand <|-- BookAppointment
    ActionCommand <|-- CancelAppointment
    ActionCommand <|-- RescheduleAppointment
    ActionCommand <|-- RequestRefill
    ActionCommand <|-- SendCareMessage
    ActionCommand <|-- RequestHelp

    class ActionService {
        +propose(user, action_type, payload) PendingAction
        +get_pending(user) PendingAction
        +confirm(action_id, user) Outcome
        +cancel(action_id, user) Outcome
    }
    class CommandRegistry {
        +register(cls)
        +build(action_type, user, payload) ActionCommand
    }
    class EventPublisher {
        +subscribe(event_type, handler)
        +publish(event)
    }
    class ReminderScheduler {
        +on_appointment_booked()
        +on_appointment_cancelled()
        +on_appointment_rescheduled()
    }
    class HealthcareProvider {
        <<interface>>
        +list_practitioners()
        +find_slots()
        +book()
        +cancel()
    }
    class PharmacyProvider {
        <<interface>>
        +submit_refill()
        +refill_status()
    }
    class CareMessagingProvider {
        <<interface>>
        +send()
    }
    class LanguageModel {
        <<interface>>
    }
    class SpeechToText {
        <<interface>>
    }
    class TextToSpeech {
        <<interface>>
    }

    ActionService --> CommandRegistry : builds commands
    ActionService --> EventPublisher : publishes ActionExecuted, Appointment*
    EventPublisher --> ReminderScheduler : notifies
    BookAppointment --> HealthcareProvider
    CancelAppointment --> HealthcareProvider
    RescheduleAppointment --> HealthcareProvider
    RequestRefill --> PharmacyProvider
    SendCareMessage --> CareMessagingProvider
    HealthcareProvider <|.. MockHealthcareProvider
    PharmacyProvider <|.. MockPharmacy
    CareMessagingProvider <|.. MockCareMessaging
    LanguageModel <|.. OpenAILanguageModel
    LanguageModel <|.. FakeLanguageModel
    SpeechToText <|.. OpenAISpeechToText
    SpeechToText <|.. FakeSpeechToText
    TextToSpeech <|.. OpenAITextToSpeech
    TextToSpeech <|.. FakeTextToSpeech
```

## Not yet built (from the design draft)

`contacts` (emergency / pharmacy phone numbers), `conversations` / `conversation_turns` (short retention), `notifications` delivery log, and an append-only `audit_log`. See `plan.md` §9.

## Demo seed data (`python -m scripts.seed`)

| Who / what | Details |
|---|---|
| Margaret ("Maggie") | Older adult, America/Los_Angeles |
| Daniel Lee | Caregiver with consent to Margaret's profile |
| Riley Chen | Support agent |
| Doctors | Dr. Elena Ruiz (Cardiology), Sam Patel, PT (Physical Therapy), Dr. Grace Kim (Primary Care) |
| Medications | Lisinopril 10 mg (blood pressure), Metformin 500 mg, Carvedilol 6.25 mg, Atorvastatin 20 mg |
