# Care Assistant Demo Guide

This walkthrough is for the existing Windows demo setup. Allow 10–15 minutes to prepare and about 8–10 minutes to present.

## 1. Prepare before presenting

1. Connect to the internet. Live chat and speech need OpenAI access.
2. Open `Dev/Backend/.env` privately and verify `FAKE_AI=false`, a working `OPENAI_API_KEY`, and `OPENAI_MAX_OUTPUT_TOKENS=3000`. Do not show this file on the projector.
3. Use the existing configured database and model settings. Do not overwrite `.env` with `.env.example`.
4. Connect your microphone and speakers. Headphones help avoid feedback during rehearsal.
5. Close any old backend instance with Ctrl+C in its terminal before restarting. Restarting is necessary after changing the key.

The API key, speech synthesis, speech transcription of generated audio, and appointment tool calling have passed live checks. A real microphone and the complete UI workflow still need a rehearsal on the presentation machine.

## 2. Start the backend — terminal 1

Open PowerShell and run:

```powershell
cd C:\Users\kunjs\Downloads\Projects\CS160_Project\Dev\Backend
powershell -ExecutionPolicy Bypass -File scripts/start_windows_demo.ps1
```

Leave this terminal open. Wait for Uvicorn to report that it is running on port 5000.

This script starts the existing local PostgreSQL cluster, applies database migrations, and starts the backend. It clears an inherited API key for this process so the updated `.env` key is used. It requires the already-installed PostgreSQL 18 and existing demo cluster; for a new machine, follow `Dev/Backend/README.md` first.

Open http://127.0.0.1:5000/api/health to check that the backend responds.

## 3. Prepare the demo account — terminal 2

In another PowerShell terminal:

```powershell
cd C:\Users\kunjs\Downloads\Projects\CS160_Project\Dev\Backend
.\.venv\Scripts\python.exe -m scripts.seed
.\.venv\Scripts\python.exe -m scripts.demo_pairing_code
```

Copy Maggie's pairing code privately. It expires after 15 minutes and can only be used once. Generate another code if needed; generating a new one invalidates the previous unused code.

Seeding adds missing demo records and upcoming medication doses. It does not erase prior appointments, messages, refill requests, or completed doses. Rehearsal actions remain saved.

## 4. Start the frontend — terminal 3

```powershell
cd C:\Users\kunjs\Downloads\Projects\CS160_Project\Dev\Frontend
npm.cmd run dev
```

Open the local URL printed by Vite, normally http://127.0.0.1:5173.

1. Choose **Pairing code** on the sign-in screen.
2. Enter the code from terminal 2 and sign in as Margaret/Maggie.
3. Use the signed-in live app. The sample **Demo mode** is not the live AI demonstration; recording is disabled there.
4. If a previous request is waiting for confirmation, review and cancel it before starting the presentation.
5. Keep **Read replies aloud** enabled. Use the larger-text option if helpful for the audience.

Use the older-adult account for conversational tasks. The current chat endpoint does not support caregiver chat; caregivers use their manual workspace.

## 5. Introduce the demo

Suggested introduction:

> “This is Maggie's care assistant. She can use everyday language to manage care tasks, or use the manual controls. I will demonstrate appointments, medication tracking, refills, doctor messaging, and requesting human help.”

Explain that the doctors, pharmacy, and messaging adapters are demo services. Records are saved in the app, but this does not book a real clinic appointment, send a real doctor message, or contact a real pharmacy.

## 6. Demonstrate the five main features

### A. Book an appointment using voice

1. Click the microphone button (**Record message**).
2. Allow browser microphone permission if prompted.
3. Say: **“I would like to book an appointment with Dr. Elena Ruiz. What times are available this week?”**
4. Click **Stop recording**. The transcript submits automatically; no Send click is needed.
5. Wait for the assistant to provide actual available choices. If none are available, ask for next week.
6. Record another message choosing a specific offered day and time. For example: **“The first time you offered works for me.”**
7. Read the confirmation summary carefully, including the doctor, date, and time.
8. Record **“Confirm”**, then stop recording. Alternatively, click the confirmation button.
9. Wait for the saved booking result.
10. Open **My care → Find appointments** and verify the booking is listed.

Use times returned by the app, not a memorized time: availability changes after bookings.

Optional extension: ask **“Please reschedule my appointment with Dr. Elena Ruiz to next week.”** Choose an offered replacement and confirm. To demonstrate cancellation, ask to cancel that specific appointment, review the summary, and confirm. Do this after showing the booking to the audience.

### B. Review medications and record a dose

1. Say or type: **“What medications are on my schedule today?”**
2. Let the assistant read the existing schedule.
3. Ask: **“Which doses have not been recorded today?”**
4. For the fictional demo patient, choose a specific pending dose from the response and say: **“I took my [medicine name] dose scheduled for [time] today.”**
5. If asked which dose, give its name and scheduled time.
6. Wait for the saved response and verify the status in the manual medication/daily-dose view.

Dose reports are saved directly, like the manual Taken/Missed buttons; they do not use the appointment confirmation card. Do not report a real dose as taken unless it actually was. This demo reviews existing prescribed schedules; it does not demonstrate creating a new prescription or changing dosage through chat.

### C. Request a prescription refill

1. Ask: **“Which of my medicines have refills available?”**
2. Choose one returned with refills remaining. For example, request Lisinopril only if the current record shows availability.
3. Say: **“Please request a refill for [medicine name].”**
4. Review the confirmation summary and say **“Confirm.”**
5. Open **My care → Prescription refills** to verify the saved request/status.

Optional edge case: the seeded Atorvastatin has zero refills. Ask about refilling it to demonstrate that the app reports the limitation instead of inventing success. Do not use this as the main successful-refill example.

### D. Message a doctor

1. Say: **“Send Dr. Elena Ruiz this message: Could your office tell me what I should bring to my next appointment?”**
2. Answer any clarification about the doctor or message.
3. Review the recipient and message in the confirmation summary.
4. Say **“Confirm.”**
5. Verify the result in **My care → Message my doctor**.

Explain that this uses the demo messaging adapter, not a real doctor's inbox.

### E. Request human help

1. Say: **“I would like help from a person with using the app.”**
2. Review the support-request summary.
3. Say **“Confirm.”**
4. Show the saved result. A request being saved does not mean an agent is already connected.

Optional second presenter: open a separate browser profile/private window, choose Email sign-in, and use the seeded support account:

- Email: `riley.chen@example.com`
- Default local demo password: `demo-password-2026`

Open the support queue and show the request. The password may differ if the account already existed or `SEED_PASSWORD` was customized. Do not sign Maggie out just to show the support queue.

## 7. Show the manual alternative

Suggested narration: “If Maggie prefers buttons, the same care services are available here.”

1. Open **My care → Find appointments**, choose a provider and available slot, and show the confirmation. Cancel the proposal if you do not want another saved appointment.
2. Show the medication schedule and Taken/Missed controls without changing additional dose records unnecessarily.
3. Open **Prescription refills**, **Message my doctor**, and **Help** to show their forms.
4. Explain that appointment, refill, message, and help proposals require confirmation before execution.

## 8. Voice tips during the presentation

- The app uses push-to-talk: click Record, speak, and click Stop. It is not always listening.
- Speak one task at a time. Wait for the response before recording again.
- Record “Confirm” or “Cancel” exactly when a confirmation is pending. These phrases also work when typed.
- Cancel an incorrect proposal and make a corrected request; do not confirm incorrect details.
- If audio autoplay is blocked, click **Play reply**. Text remains visible.
- If the microphone fails, type the same sentence to continue the demo.
- Refreshing the page clears the visible conversation history, while saved care records and pending actions remain. Avoid refreshing mid-conversation.

## 9. Troubleshooting

| Problem | What to do |
| --- | --- |
| Invalid API key / AI unavailable | Verify the backend `.env` privately, stop the backend, and restart with `start_windows_demo.ps1`. An old shell environment key can override the file when starting another way. |
| Port 5000 already in use | Stop the previous backend with Ctrl+C in its terminal, then start one backend instance. |
| Pairing code rejected | Run `demo_pairing_code` again and use the new code immediately. |
| Microphone button disabled | Use the signed-in live app on localhost/HTTPS. Wait for any current request to finish. Use a browser supporting MediaRecorder. |
| Microphone permission denied | Allow microphone access in browser site settings and check the selected input device. |
| No spoken reply | Enable Read replies aloud, check speaker volume, then try Play reply. Browser autoplay may require a click. |
| No available appointments | Ask for another date range or provider. Choose only returned available slots. |
| Dose cannot be changed | It may already have been recorded or no longer be eligible. Inspect the current schedule instead of repeatedly submitting. |
| Refill rejected | Check remaining refills and existing requests; use an eligible medication for the success example. |
| Request timed out | Check whether a pending confirmation or saved record already exists before submitting again. |
| Backend/database does not start | Read the terminal error. This startup helper assumes the existing local demo cluster. Use the backend README for first-time setup. |

## 10. Rehearsal checklist

- [ ] Backend and frontend are running.
- [ ] Signed in as Maggie in live mode.
- [ ] Real microphone recording transcribes correctly.
- [ ] Spoken reply is audible.
- [ ] One appointment booked and visible in the manual view.
- [ ] Medication schedule loads and a fictional dose report saves.
- [ ] One eligible refill request saves.
- [ ] One doctor message saves.
- [ ] One human-help request saves.
- [ ] Spoken Confirm and Cancel both work.
- [ ] Manual controls remain usable.
- [ ] No API keys or private configuration visible on screen.

After presenting, stop the frontend and backend with Ctrl+C in their terminals. Saved demo records remain for the next run.

## Sample prescriptions for every demo account

The local backend `.env` enables `DEMO_MEDICATIONS_ON_SIGNUP=true`. Newly created older-adult profiles receive four fictional prescriptions automatically: Lisinopril, Metformin, Carvedilol, and Atorvastatin. The first three have available refills; Atorvastatin starts with zero for the contact-doctor example. Existing records and refill counts are not overwritten.

To populate existing local demo profiles again, run from `Dev/Backend`:

```powershell
.\.venv\Scripts\python.exe -m scripts.seed_demo_medications --all
```

Then use **Refresh medications** in Prescription refills, or reopen the panel. Restart the backend after changing the demo setting. Leave this setting false for any deployment using real patient information; `.env.example` defaults to false.
