# Project Documents — Care Companion (CS 160, Team 4)

Product, specification and architecture documents for the voice-first healthcare assistant for older adults. Code lives in [`Dev/`](../Dev); media assets (screenshots, audio) live in [`assets/`](../assets).

## Contents

| Folder | Document | What it covers |
|---|---|---|
| `product/` | [Product vision, personas & scope](product/product-vision.md) | Problem, vision statement, personas, survey findings, the seven core features, out-of-scope list |
| | [Product backlog](product/product-backlog.md) | PB-01…PB-07 and SR-01…SR-10 user stories with priority, points, sprint and current status; open items |
| `specifications/` | [Requirements specification](specifications/requirements-specification.md) | Actors; functional requirements per feature with acceptance criteria and implementation status; non-functional requirements; assumptions |
| | [API specification](specifications/api-specification.md) | Every REST route on `main`, the action types behind the confirmation pipeline, configuration |
| `architecture/` | [System architecture](architecture/system-architecture.md) | Tech stack, block diagram, component diagram, MVC split, design patterns, runtime behaviour, deployment view |
| | [Sequence diagrams](architecture/sequence-diagrams.md) | Booking by voice, appointment reminders, medication doses, refills, care messages + guardrail, help requests, caregiver pairing |
| | [Data model](architecture/data-model.md) | ER diagram, database-enforced rules, model-layer class diagram, seed data |
| `sprints/` | [Sprint history](sprints/README.md) | What each sprint set out to do and delivered, with links to reports and backlogs |

## Other documents in the repository

| Document | Purpose |
|---|---|
| [`plan.md`](../plan.md) | The team's living project plan and decision log (the most detailed design rationale) |
| [`DEMO_GUIDE.md`](../DEMO_GUIDE.md) | Step-by-step demo script |
| [`Dev/README.md`](../Dev/README.md), [`Dev/Backend/README.md`](../Dev/Backend/README.md), [`Dev/Frontend/README.md`](../Dev/Frontend/README.md) | Setup and run instructions |
| [`Dev/Backend/docs/`](../Dev/Backend/docs) | Voice / LLM payload contracts |
| [`Sprints/`](../Sprints) | Course sprint instructions, survey responses, Sprint 1 report PDFs |
| [Team 4 Backlogs (Google Sheet)](https://docs.google.com/spreadsheets/d/1PyE_Iw9B7tvLMdN2w4PInKtuA1yfTM7f881EL9eztDg/edit) | Source of truth for task status, assignments, hours and sprint logs |

## Keeping these documents current

- Diagrams are Mermaid, so they render on GitHub and are edited as text — no binary diagram files to conflict.
- When a migration changes a table, update [data-model.md](architecture/data-model.md).
- When a route is added, update [api-specification.md](specifications/api-specification.md) (FastAPI `/docs` remains authoritative).
- When a backlog item changes status, update the Google Sheet first, then the snapshot in [product-backlog.md](product/product-backlog.md).
