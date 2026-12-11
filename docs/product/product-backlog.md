# Product Backlog

> **Source of truth:** the team's shared Google Sheet, [Team 4 Backlogs](https://docs.google.com/spreadsheets/d/1PyE_Iw9B7tvLMdN2w4PInKtuA1yfTM7f881EL9eztDg/edit?gid=0#gid=0). It also holds the per-sprint backlogs, sprint logs and meeting notes.
>
> This page is a snapshot for readers of the repository. **Status** here reflects what is merged into `main` as of the last commit (Nov 30, 2026, PR #42); a few rows in the Sheet were last updated mid-Sprint 4 and still show "In review" or "Blocked" for work that has since been merged.

## Core features

| ID | Area | User story | Priority | Points | Sprint | Status | Notes / evidence |
|---|---|---|---|---|---|---|---|
| PB-01 | Appointments | As a user, I want to book a doctor appointment so that I can schedule care more easily. | High | 8 | 2 (cancel/reschedule in 4) | ✅ Done | Slot search, booking, cancel and reschedule through the confirmation pipeline (stacked PRs #11–#14, merged via #15 and #32; cancel/reschedule in #38). Survey: 12/13 top three. |
| PB-02 | Reminders | As a user, I want appointment reminders so that I do not miss scheduled care. | High | 5 | 2 | ✅ Done | Reminder worker + `AppointmentBooked` / `Cancelled` / `Rescheduled` subscribers (merged via #15 and #32). Survey: 9/13. |
| PB-03 | Medication | As a user, I want medication reminders so that I can keep track of my doses. | High | 8 | 2 (worker hookup in 4) | ✅ Done | Schedules, DST-safe dose generation, taken/missed, re-prompt then missed (PR #21, #34). Survey: 3.62/5 avg. |
| PB-04 | Medication | As a user, I want prescription refill assistance so that I can request refills before I run out of medication. | Medium | 8 | 4 | ✅ Done | `RequestRefill` command, fuzzy medication match, mock pharmacy status tracking (PR #38). |
| PB-05 | Accessibility | As a user, I want multilingual voice support so that I can use the assistant in my preferred language. | Stretch | 13 | TBD | ⏸ Deferred | English only; code follows the "designed to grow" habits in `plan.md` §6.8 (user language passed through, text in `views/messages.py`). |
| PB-06 | Support | As a user, I want human assistance or a live-agent handoff when needed so that I can get help with difficult requests. | Medium | 8 | 4 | ✅ Done (simple version) | `RequestHelp` command + support-agent queue (`GET /assistance/queue`, `PATCH /assistance/{id}`) (PR #38). No live call/chat. |
| PB-07 | Care communication | As a user, I want to message my doctor or care team so that I can communicate about my care. | Medium | 8 | 4 | ✅ Done (send only) | `SendCareMessage` command via mock messaging; emergency wording refused (PR #34). Replies / read status not built. |

## Supporting requirements

| ID | User story | Priority | Sprint | Status | Notes / evidence |
|---|---|---|---|---|---|
| SR-01 | As the team, we want a FastAPI backend organized as MVC so that every feature follows one clear structure. | High | 2 | ✅ Done | Flask → FastAPI (PR #2–#4) |
| SR-02 | As the team, we want PostgreSQL with Alembic migrations so that every teammate's database has the same tables. | High | 2 | ✅ Done | 7 migrations in `Dev/Backend/alembic/versions` (PR #16 onward) |
| SR-03 | As a user, I want to log in securely so that only I can use my account. | High | 2 | ✅ Done | Register, login, rotating refresh tokens, logout, pairing codes (PR #17, #18) |
| SR-04 | As a user, I want to see only my own information, and share it only with caregivers I approve. | High | 2 | ✅ Done | Consent grants + `require_access()`; not allowed → 404 (PR #18) |
| SR-05 | As a user, I want the assistant to read back every important action and wait for my yes before doing it. | High | 2 | ✅ Done | Pending actions, Command classes, `ActionService.confirm()` (PR #11, merged via #15) |
| SR-06 | As the team, we want a mock healthcare provider and demo data so that features work without real hospital systems. | High | 2 | ✅ Done | FHIR-shaped mock provider + Margaret seed (PR #19) |
| SR-07 | As a user, I want reminders to arrive on time even when I'm not using the app. | High | 2 | ✅ Done | DB-polling reminder worker + `GET /notifications` (PR #13, merged via #15) |
| SR-08 | As a user, I want to ask for things in my own words so that I don't have to learn menus. | High | 2–4 | ✅ Done | Conversation controller, AI tool proposals, Whisper/TTS voice (PR #5, #31, #40, #41) |
| SR-09 | As a user, if I describe an emergency, I want to be told to call 911 right away instead of getting a normal reply. | High | 4 | ✅ Done (keyword check) | Keyword guardrail before the AI (PR #29). AI-based check (S4-17) not started. |
| SR-10 | As a user, I want my account protected from password and pairing-code guessing. | High | 4 | ✅ Done | Per-IP limit on login/register/pair: 5 tries / 60 s → 429 (PR #30) |

## Not built / candidate future work

| Item | Origin | Why it is open |
|---|---|---|
| Undo a completed action (`POST /actions/{id}/undo`) | `plan.md` §5.3, stretch | Stretch goal; commands already carry a `reversible` flag |
| Care-team message replies and read status | PB-07 | Cut to "send only" per the §17 cut order |
| Notification when a refill becomes ready | PB-04 | Status is pulled on request only |
| Automatic help offer after repeated recognition failures | PB-06 | Command supports `reason: "repeated_failures"`; controller does not trigger it yet |
| Caregiver notification after N missed doses (with consent) | PB-03 / FR-8.4 | Deferred; needs consent + "tell the user" flow |
| AI-based emergency check after the keyword guardrail | SR-09 / S4-17 | Not started |
| Multilingual voice (PB-05) | Survey | Stretch |
| Contacts table (emergency / pharmacy phone numbers) | Data model draft | Not yet needed by a built feature |

## Sprint backlogs (task level)

| Sprint | Dates | Tasks | Link |
|---|---|---|---|
| Sprint 1 | Sep 21 – Oct 4 | Planning & specification | [Sprint 1 Backlog](https://docs.google.com/spreadsheets/d/1PyE_Iw9B7tvLMdN2w4PInKtuA1yfTM7f881EL9eztDg/edit?gid=616597569) · [Log](https://docs.google.com/spreadsheets/d/1PyE_Iw9B7tvLMdN2w4PInKtuA1yfTM7f881EL9eztDg/edit?gid=427637020) |
| Sprint 2 | Oct 5 – Oct 18 | S2-01 … S2-17 (foundation, PB-01–03) | [Sprint 2 Backlog](https://docs.google.com/spreadsheets/d/1PyE_Iw9B7tvLMdN2w4PInKtuA1yfTM7f881EL9eztDg/edit?gid=995633524) · [Log](https://docs.google.com/spreadsheets/d/1PyE_Iw9B7tvLMdN2w4PInKtuA1yfTM7f881EL9eztDg/edit?gid=1696265019) |
| Sprint 3 | Oct 19 – Nov 1 | S3-01 … S3-04 (review / integration) | [Sprint 3 Backlog](https://docs.google.com/spreadsheets/d/1PyE_Iw9B7tvLMdN2w4PInKtuA1yfTM7f881EL9eztDg/edit?gid=3001) · [Log](https://docs.google.com/spreadsheets/d/1PyE_Iw9B7tvLMdN2w4PInKtuA1yfTM7f881EL9eztDg/edit?gid=3002) |
| Sprint 4 | Nov 2 – Nov 15 | S4-01 … S4-20 (merge, PB-04/06/07, voice, guardrails) | [Sprint 4 Backlog](https://docs.google.com/spreadsheets/d/1PyE_Iw9B7tvLMdN2w4PInKtuA1yfTM7f881EL9eztDg/edit?gid=4001) · [Log](https://docs.google.com/spreadsheets/d/1PyE_Iw9B7tvLMdN2w4PInKtuA1yfTM7f881EL9eztDg/edit?gid=4002) |
