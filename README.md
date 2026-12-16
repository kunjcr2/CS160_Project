# Care Companion

Care Companion is a voice assistant that helps older adults handle everyday healthcare tasks by talking. Patient portals expect people to log in, read small text, and click through menus. With Care Companion, the user says what they need ("I need to see Dr. Kim next week"), the assistant reads the action back in plain language, and nothing happens until the user says yes.

It was built by Team 4 for CS 160 Software Engineering at San José State University, Fall 2026. It's a prototype: the doctor's office, pharmacy, and care team are mock services, and all data is made up.

## What it does

- Talk to it by voice or text. Speech is turned into text with OpenAI Whisper, and replies are read aloud with OpenAI TTS.
- Book, reschedule, and cancel appointments, with reminders the day before, the morning of, and an hour before.
- Follow a medication schedule. When a dose is due, the user taps Taken or Missed. With no answer, the app reminds them again after 30 minutes and marks the dose missed after an hour.
- Request prescription refills.
- Send a message to the care team.
- Watch for emergencies. If the user says something like "I have chest pain", the assistant tells them to call 911 before doing anything else.
- Let a family caregiver set up the account, choose what they're allowed to see, and connect the older adult's device with a one-time pairing code.
- Let support staff see help requests in a queue and mark them as taken or resolved. (Replying to the user isn't built yet.)

Every action that changes something (booking, cancelling, refilling, sending a message) goes through the same steps: the assistant proposes it, the user reviews it, the user confirms, and only then does it run.

## Tech stack

- Frontend: React and Vite
- Backend: Python and FastAPI, organized as MVC
- Database: PostgreSQL, with SQLAlchemy and Alembic migrations
- AI and voice: OpenAI API (tool calling, Whisper, TTS)
- Security: argon2 password hashing, short-lived JWT access tokens, refresh tokens in an HttpOnly cookie, rate limiting on sign-in
- Tests: pytest for the backend, Playwright for the frontend

## Running it locally

You need Python 3.12 or newer, Node.js, and PostgreSQL running on your machine.

- [Dev/README.md](Dev/README.md) is the short version: start the backend and frontend in two terminals.
- [Dev/Backend/README.md](Dev/Backend/README.md) covers first-time setup: databases, the `.env` file, migrations, demo data, and the reminder worker.
- [Dev/Frontend/README.md](Dev/Frontend/README.md) covers the frontend, its demo and live modes, and its tests.

Once both are running, open http://localhost:5173. The API docs are at http://127.0.0.1:5000/docs.

## Repository layout

- `Dev/Backend`: FastAPI app, database migrations, seed scripts, and tests
- `Dev/Frontend`: React app and end-to-end tests
- `Sprints`: sprint reports and diagrams
- `docs`: architecture, API and requirements specs, and the product backlog (see [docs/README.md](docs/README.md))
- `assets`: app screenshots, voice samples, and sounds
- `plan.md`: the team's project plan (scope, architecture, data model, API design, and decisions)
- `DEMO_GUIDE.md`: steps for the class demo

## Team

- Zohreh Ashtarilarki: backend (project setup, authentication, caregiver accounts and pairing, medication reminders, care messages, emergency guardrail, rate limiting)
- Amarjargal Ayurzana: backend (confirmation pipeline, appointments and reminders, refills, support queue)
- Kunj Shah: AI and voice
- Moebius Yang: frontend
