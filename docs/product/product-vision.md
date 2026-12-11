# Product Vision, Personas and Scope

**Product:** Care Companion — a voice-first healthcare assistant for older adults
**Course:** CS 160 Software Engineering, Section 05 · Fall 2026 · San José State University
**Team 4:** Moebius Yang · Zohreh Ashtarilarki · Amarjargal Ayurzana · Kunj Shah

Sources: [`Sprints/Sprint-(-1)/IDEA.md`](../../Sprints/Sprint-%28-1%29/IDEA.md), [`Sprints/Sprint-(-1)/FEATURES_RAW.md`](../../Sprints/Sprint-%28-1%29/FEATURES_RAW.md), [`plan.md`](../../plan.md) §1–2.

---

## 1. Problem statement

Healthcare scheduling, reminders and provider messaging have moved into patient portals and apps that assume the user can log in, read small text, navigate menus and type quickly. Many older adults cannot. Their options narrow to waiting on hold, asking a family member, or giving up — and giving up is common and costly: delayed follow-ups, missed medication doses and a growing sense of dependence.

| Friction | What it looks like today |
|---|---|
| Scheduling | Portal login → password reset → find department → parse a calendar grid |
| Appointment recall | A paper card that gets lost; a portal notification that is never seen |
| Reaching the doctor | Secure-message inbox buried several taps deep |
| Medication | Pill organizer + memory; no confirmation anyone else can see |

## 2. Product vision

> **FOR** older adults who live independently but find current apps and patient portals unusable,
> **WHO** need to manage healthcare without depending on a family member for every task,
> **CARE COMPANION** is a voice-first assistant
> **THAT** handles appointments, reminders, medications, refills and messages to the care team through conversation,
> **UNLIKE** general-purpose assistants that are text-first and unconnected to the user's care,
> **OUR PRODUCT** reads back every important action in plain language and waits for a clear "yes" before doing it.

**Design principle:** *The user never has to navigate. They only have to talk and confirm.*

## 3. Personas

| Persona | Role | What they need |
|---|---|---|
| **Margaret ("Maggie"), 78** | Primary user. Retired teacher, arthritis, reading glasses, cannot reliably log into her patient portal. Sees a cardiologist and a physical therapist; takes four medications. | Book and change appointments and remember medications without a password. |
| **David, 71** | Primary user. More comfortable with software, early hearing loss, increasingly isolated. | Simple, reliable interaction; patience with misheard words. |
| **Priya, 44** | Caregiver (David's daughter) — the person most likely to buy and set it up. | Reassurance without surveillance; setup that does not require her father's participation. |

## 4. Survey findings (13 respondents)

| Finding | Evidence |
|---|---|
| Appointment booking dominates | 12/13 put it in their top three features |
| Reminders come next | Appointment reminders 9/13, medication reminders 8/13 in top three |
| The problem is real | 7/13 said the older adult had delayed or avoided care because scheduling was too hard |
| Patient portals are the main difficulty | 7/13; language barriers 5/13 |
| Confirmation is a trust requirement | 10/13 would allow money-related actions only if they approve every one |
| Caregiver sharing must be limited | Appointments and medication status acceptable; only 1/13 chose conversation transcripts |
| Proactive check-ins are controversial | 7/13 "it depends on how often"; 3/13 negative |
| Ride booking is weak | 1/13 in top three |

**Limitation:** all 13 respondents were caregivers/supporters, not older adults. Every product decision is a hypothesis until validated with intended users.

## 5. Scope — the seven core features

| ID | Feature | Priority | Points |
|---|---|---|---|
| PB-01 | Doctor appointment booking (incl. cancel / reschedule) | High | 8 |
| PB-02 | Appointment reminders | High | 5 |
| PB-03 | Medication reminders (taken / missed) | High | 8 |
| PB-04 | Prescription refill assistance | Medium | 8 |
| PB-05 | Multilingual voice support | Stretch (deferred) | 13 |
| PB-06 | Human assistance / support handoff | Medium | 8 |
| PB-07 | Messaging a doctor / care team | Medium | 8 |

### Supporting requirements (every feature depends on these)
Conversational interface (voice with text fallback) · authentication · authorization and consent · confirmation before every outside-world action · error handling and human fallback · mock healthcare services.

### Explicitly out of scope
- Real Epic/Cerner (FHIR), pharmacy, rideshare, travel or payment integrations — replaced by mock adapters shaped like the real APIs.
- Medical advice, diagnosis, or emergency detection beyond a basic "call 911" guardrail.
- Fall detection or any hardware.
- HIPAA certification or clinical validation (we design *toward* HIPAA-aligned handling but do not claim compliance).
- Transportation/travel booking (in the original idea; cut after the survey).
- A full caregiver monitoring dashboard.

## 6. Success criteria

The final prototype demonstrates that React communicates with FastAPI; FastAPI persists data in PostgreSQL; the backend uses OpenAI for speech-to-text, language understanding and speech output; mock provider workflows support the selected features; important actions require confirmation and users see only their own data; human fallback works; and the project is documented and testable.
