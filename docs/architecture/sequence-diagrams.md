# Sequence Diagrams

One diagram per core flow, matching the code on `main`. All diagrams render on GitHub (Mermaid). See [system-architecture.md](system-architecture.md) for the components named here.

---

## 1. Book an appointment by voice (PB-01 + confirmation pipeline)

```mermaid
sequenceDiagram
    actor U as Older adult
    participant FE as React app
    participant AI as /ai routes (conversation controller)
    participant LLM as OpenAI (chat + tools)
    participant SVC as Model services
    participant MP as Mock provider
    participant DB as PostgreSQL

    U->>FE: "Book me with Dr. Ruiz this week" (mic)
    FE->>AI: POST /ai/transcribe (audio)
    AI-->>FE: transcript
    FE->>AI: POST /ai/chat {text, history}
    AI->>AI: emergency guardrail (keywords)
    AI->>LLM: messages + "care" tool
    LLM-->>AI: tool call: slots(provider, dates)
    AI->>SVC: find slots
    SVC->>MP: find_slots()
    MP-->>SVC: free slots
    AI->>LLM: tool result (≤ 3 options)
    LLM-->>AI: "I have Tue 10:30, Wed 9:00, Thu 2:00…"
    AI-->>FE: reply
    FE-->>U: shows + speaks options (/ai/tts)

    U->>FE: "The first time works"
    FE->>AI: POST /ai/chat
    AI->>LLM: messages + tool
    LLM-->>AI: tool call: propose book_appointment(slot_id)
    AI->>SVC: ActionService.propose()
    SVC->>SVC: BookAppointment.validate (slot free, user owns request)
    SVC->>DB: INSERT pending_actions (proposed, expires in 5 min)
    AI-->>FE: reply + pending action summary
    FE-->>U: Confirmation card "Dr. Elena Ruiz, Tue Dec 15, 10:30 AM… Confirm?"

    U->>FE: "Confirm" (voice or button)
    FE->>SVC: POST /actions/{id}/confirm
    SVC->>DB: lock row (owner, status = proposed, not expired)
    SVC->>SVC: revalidate slot
    SVC->>MP: book(slot)
    SVC->>DB: INSERT appointments; pending_action → executed
    SVC->>SVC: publish AppointmentBooked
    SVC-->>FE: outcome "Your appointment is booked."
    FE-->>U: shows + speaks result
```

**Alternate paths:** slot taken before confirmation → "That time is no longer available" and new options; provider down → plain-language failure + office phone number; "no" → `POST /actions/{id}/cancel`; double-tap on Confirm → same stored result (idempotent).

## 2. Appointment reminder (PB-02, Observer + worker)

```mermaid
sequenceDiagram
    participant SVC as Appointment service
    participant EV as EventPublisher
    participant RS as reminder_scheduler
    participant DB as PostgreSQL
    participant W as Reminder worker
    participant FE as React app
    actor U as Older adult

    SVC->>EV: publish AppointmentBooked
    EV->>RS: on_appointment_booked
    RS->>DB: INSERT appointment_reminders (day_before, morning_of, hour_before) in user's local time

    loop every ~30 s
        W->>DB: SELECT due reminders FOR UPDATE SKIP LOCKED
        W->>DB: status scheduled → sent
    end

    loop every 15–30 s while the app is open
        FE->>SVC: GET /notifications
        SVC-->>FE: due reminders
    end
    FE-->>U: Reminder card "Your appointment with Dr. Ruiz is tomorrow at 10:30 AM"
    U->>FE: OK
    FE->>SVC: POST /appointment-reminders/{id}/acknowledge
```

Cancelling publishes `AppointmentCancelled` → its reminders are cancelled. Rescheduling publishes `AppointmentRescheduled` → old reminders cancelled, new ones created.

## 3. Medication dose: taken / missed (PB-03)

```mermaid
sequenceDiagram
    participant W as Reminder worker
    participant DB as PostgreSQL
    participant FE as React app
    actor U as Older adult

    W->>DB: dose due → status sent
    FE->>DB: GET /notifications (via API)
    FE-->>U: "Time to take your Lisinopril, 10 mg."  [Taken] [Missed]
    alt user answers
        U->>FE: Taken
        FE->>DB: POST /medication-reminders/{id}/taken → taken
    else no answer for 30 min
        W->>DB: re-prompt (shown again)
        FE-->>U: "Second reminder"
        opt still no answer at 60 min
            W->>DB: status → missed
        end
    end
```

## 4. Prescription refill (PB-04)

```mermaid
sequenceDiagram
    actor U as Older adult
    participant AI as Conversation controller
    participant SVC as ActionService / RequestRefill
    participant DB as PostgreSQL
    participant PH as Mock pharmacy

    U->>AI: "I'm almost out of my blood pressure pill"
    AI->>SVC: propose request_refill(medication_name)
    SVC->>DB: match active medications (name, then instructions)
    alt several matches
        SVC-->>U: "Which one do you mean: …?"
    else no refills left
        SVC-->>U: "No refills remain — contact your doctor" (offer PB-07)
    else one match
        SVC->>DB: pending action "Request a refill of Lisinopril 10 mg?"
        U->>SVC: Confirm
        SVC->>DB: lock medication, refills_remaining − 1, INSERT refill_requests
        SVC->>PH: submit refill
        PH-->>SVC: external_ref
        SVC-->>U: "Your refill request was sent."
    end
    Note over U,PH: Later: GET /older-adults/{id}/refills pulls status requested → in_progress → ready
```

## 5. Message the care team, with emergency guardrail (PB-07)

```mermaid
sequenceDiagram
    actor U as Older adult
    participant AI as Conversation controller
    participant GR as Emergency guardrail
    participant SVC as ActionService / SendCareMessage
    participant MSG as Mock care messaging
    participant DB as PostgreSQL

    U->>AI: "Tell Dr. Kim my knee is still sore"
    AI->>GR: check_emergency(text)
    alt emergency wording ("chest pain", "can't breathe"…)
        GR-->>U: "This sounds like an emergency. Please call 911 now." (nothing sent, AI not called)
    else normal
        AI->>SVC: propose send_care_message(provider, body)
        SVC-->>U: read back "I will send Dr. Kim: '…'. Should I send it?"
        U->>SVC: Confirm
        SVC->>MSG: send
        SVC->>DB: INSERT messages (sent | failed)
        SVC-->>U: "Your message was sent."
    end
```

## 6. Request human help (PB-06)

```mermaid
sequenceDiagram
    actor U as Older adult
    participant SVC as ActionService / RequestHelp
    participant DB as PostgreSQL
    actor A as Support agent

    U->>SVC: "I want to talk to a person" → propose request_help(summary)
    SVC-->>U: read back summary (never the transcript) → Confirm?
    U->>SVC: Confirm
    SVC->>DB: INSERT assistance_requests (open)
    SVC-->>U: "Done. A support person will contact you soon. If this is an emergency, call 911 now."
    A->>DB: GET /assistance/queue (oldest first)
    A->>DB: PATCH /assistance/{id} {in_progress} (second agent → 409)
    A->>DB: PATCH /assistance/{id} {resolved}
```

## 7. Caregiver setup and device pairing (SR-03, SR-04)

```mermaid
sequenceDiagram
    actor C as Caregiver
    participant API as FastAPI
    participant DB as PostgreSQL
    actor U as Older adult's device

    C->>API: POST /auth/register, /auth/login
    C->>API: POST /older-adults {display_name, timezone, …}
    API->>DB: INSERT users (older_adult) + consent_grants (profile:manage)
    C->>API: POST /auth/pairing-codes
    API->>DB: INSERT pairing_codes (hashed, 15 min, single use)
    API-->>C: 8-digit code
    C-->>U: tells code (phone / in person)
    U->>API: POST /auth/pair {code}  (rate-limited)
    API->>DB: mark code used, INSERT sessions
    API-->>U: access token + HttpOnly refresh cookie (long-lived)
```
