# Assets

Images and sound files for Care Companion — for reports, slides, the demo, and testing the voice pipeline. Design and specification documents are in [`docs/`](../docs).

```text
assets/
├── images/
│   └── screenshots/      UI screenshots (demo mode, 1440×900 @2x and 390×844 mobile)
├── audio/
│   ├── voice-samples/    Spoken test requests (16 kHz mono WAV)
│   └── sounds/           Short UI sounds (44.1 kHz mono WAV)
└── scripts/
    └── capture-screenshots.mjs   Re-creates the screenshots
```

## Images — `images/screenshots/`

Captured from the frontend's built-in **demo mode** (`VITE_DATA_MODE=demo`): sample data only, no backend or real records. Dates in the shots are relative to the day they were captured (Dec 10, 2026, after PR #42).

| File | Shows |
|---|---|
| `01-home-desktop.png` | Home screen: quick care tasks, conversation panel and today's reminders |
| `02-home-desktop-full.png` | Full page including the "My care" task area |
| `03-conversation-confirmation.png` | Assistant proposes an appointment; confirmation card (Confirm / Cancel) |
| `04-conversation-confirmed.png` | After confirming |
| `05-reminders-due.png` | Medication and appointment reminders due |
| `06-reminder-taken.png` | Medication dose marked Taken |
| `07-care-find-appointments.png` | Choose a doctor and date range, available times |
| `08-care-booking-review.png` | Reviewing a selected time before booking |
| `09-care-medications.png` | Daily medication doses |
| `10-care-message-doctor.png` | Message my doctor |
| `11-care-refills.png` | Prescription refills |
| `12-care-help.png` | Ask for help (human assistance) |
| `13-support-queue-preview.png` | Support-agent queue preview |
| `17-care-medicare-info.png` | General Medicare and prescription-coverage information |
| `14-larger-text.png` | "Larger text" accessibility mode |
| `15-home-mobile.png`, `16-home-mobile-full.png` | Phone-sized layout |

**Re-capture** after UI changes (needs Google Chrome):

```bash
npm --prefix Dev/Frontend ci
```

```bash
npm --prefix Dev/Frontend run dev
```

```bash
node assets/scripts/capture-screenshots.mjs assets/images/screenshots
```

## Audio — `audio/voice-samples/`

Synthetic recordings (macOS text-to-speech, "Samantha" voice) of the requests used in the demo and tests. 16 kHz mono 16-bit WAV — a format the `/ai/transcribe` endpoint accepts. Use them to exercise speech-to-text without a live microphone, or to check transcription with `Dev/Backend/scripts/benchmark_stt.py`.

| File | Spoken text | Exercises |
|---|---|---|
| `01-book-appointment.wav` | "I would like to book an appointment with Doctor Elena Ruiz. What times are available this week?" | PB-01 slot search |
| `02-choose-first-time.wav` | "The first time you offered works for me." | PB-01 slot choice |
| `03-confirm.wav` | "Yes, please confirm." | Confirmation |
| `04-cancel-appointment.wav` | "Please cancel my appointment with Doctor Ruiz." | PB-01 cancel |
| `05-reschedule.wav` | "Can I move my cardiology appointment to next Tuesday morning?" | PB-01 reschedule |
| `06-medication-taken.wav` | "I took my Lisinopril." | PB-03 |
| `07-refill.wav` | "I'm almost out of my blood pressure pill." | PB-04 fuzzy match |
| `08-message-doctor.wav` | "Send a message to Doctor Kim. My knee has been sore since my last visit." | PB-07 |
| `09-request-help.wav` | "I want to talk to a person." | PB-06 |
| `10-emergency-guardrail.wav` | "I have chest pain and I can't breathe." | Emergency guardrail → "call 911" |
| `11-slow-speech.wav` | "I need... um... to see the heart doctor... sometime next week." (slow, with hesitation) | Slow speech / pauses (NFR-1) |

These are clean synthetic voices; they do **not** substitute for recordings of older adults when measuring NFR-1 accuracy.

## Audio — `audio/sounds/`

Original tones generated for this project (no third-party audio, no licensing restrictions). Soft, low-volume, decaying sine chords chosen to be audible but not startling.

| File | Intended use |
|---|---|
| `reminder-chime.wav` | A reminder becomes due (two rising notes) |
| `confirm-success.wav` | An action was confirmed and saved |
| `attention.wav` | An error or something that needs the user's attention (two falling notes) |

The frontend does not play these yet; to use one, copy it into `Dev/Frontend/public/` (or import it from a component) and play it with `new Audio(url)`.

## Guidelines

- No real patient data, faces, or personal information in any asset. Screenshots must come from demo mode or seeded demo accounts.
- Keep files reasonably small (PNG screenshots, short WAVs). Prefer adding diagrams as Mermaid in `docs/` rather than image files.
- Only add third-party media with a license that allows it, and note the source and license here.
