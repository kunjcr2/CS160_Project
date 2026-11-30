import { useState } from "react";
import { useCareRecords } from "../../controllers/useCareRecords.js";
import { HELP_MAX_LENGTH, REQUEST_STATUS } from "../../models/careRequests.js";
import { formatWhen } from "../../models/reminders.js";

export function RequestAvailability({ api, enabled, service }) {
  if (!enabled) return <p className="service-notice" role="status">
    {service} is not available yet. Please try again later.
  </p>;
  if (api.mode === "demo") return <p className="service-notice">
    Demo only. Requests stay in this tab until you reload. No real person or pharmacy is contacted.
  </p>;
  return null;
}

export function RecordFeedback({ records, label }) {
  return <>
    {records.loading && <p role="status">Loading {label}...</p>}
    {records.error && <p className="error" role="alert">{records.error}</p>}
    <button className="secondary" disabled={records.loading} onClick={records.refresh}>
      Refresh {label}
    </button>
  </>;
}

function RequestHistory({ records, title, empty, timeZone, kind }) {
  return <section className="request-history" aria-label={title}>
    <h4>{title}</h4>
    <RecordFeedback records={records} label={kind === "help" ? "help requests" : "refill requests"} />
    {!records.loading && !records.error && !records.rows.length && <p>{empty}</p>}
    <ul className="care-list">
      {records.rows.map((row) => <li key={row.id}>
        <strong>{kind === "help" ? row.summary || "Help requested without a summary" : `${row.medication_name} · ${row.dosage}`}</strong>
        <p className="request-status">{REQUEST_STATUS[row.status] || "Status unavailable"}</p>
        {row.status_message && <p>{row.status_message}</p>}
        <p>{formatWhen(row.created_at, timeZone)}</p>
        {row.assigned_to && <p>Assigned to {row.assigned_to}</p>}
      </li>)}
    </ul>
  </section>;
}

export function HelpRequest({ api, userId, timeZone, disabled, draft, setDraft, onPropose, revision, proposalError, receipt }) {
  const enabled = api.careRequests?.help === true;
  const hasHistory = enabled && api.careRequests?.helpHistory === true;
  const records = useCareRecords(api, "listHelpRequests", userId, hasHistory, revision);
  return <div className="care-content">
    <h3>Ask for help</h3>
    <p>Share a short summary of what you need help with. Your conversation transcript is not included.</p>
    <RequestAvailability api={api} enabled={enabled} service="Human support" />
    <form className="care-form message-form" aria-label="Request support" onSubmit={(event) => {
      event.preventDefault();
      if (enabled && !disabled && draft.length <= HELP_MAX_LENGTH) onPropose(draft.trim());
    }}>
      <label htmlFor="help-summary">What do you need help with?</label>
      <textarea id="help-summary" rows={3} maxLength={HELP_MAX_LENGTH} value={draft}
        disabled={!enabled || disabled} onChange={(event) => setDraft(event.target.value)}
        aria-describedby="help-summary-hint" />
      <p id="help-summary-hint" className="quiet-label">Optional · {draft.length} / {HELP_MAX_LENGTH} characters. Review this summary before sharing it.</p>
      <button className="primary" disabled={!enabled || disabled || draft.length > HELP_MAX_LENGTH}>
        Review help request
      </button>
      {proposalError && <p className="error" role="alert">{proposalError}</p>}
    </form>
    {!hasHistory && api.mode === "live" && <section aria-label="Help submission">
      {receipt && <><h4>Help request submitted</h4><p role="status">{receipt.message}</p></>}
      <p>You can submit a request here. Live progress and previous help requests are not available on this screen.</p>
    </section>}
    {hasHistory && <RequestHistory records={records} title="Your help requests" kind="help"
      empty="No help requests yet." timeZone={timeZone} />}
  </div>;
}

export function RefillRequests({ api, userId, timeZone, disabled, onPropose, onMessageDoctor, onAsk, revision, proposalError }) {
  const enabled = api.careRequests?.refills === true;
  // Reading existing medications uses the verified medication API even when
  // refill submission is unavailable. Never infer remaining refills from doses.
  const medications = useCareRecords(api, "listMedications", userId, true, revision);
  const history = useCareRecords(api, "listRefillRequests", userId, enabled, revision, { poll: api.mode === "live", paused: disabled });
  const [medicationId, setMedicationId] = useState("");
  const medication = medications.rows.find((row) => row.id === medicationId && !row.stopped_at);
  const known = Number.isInteger(medication?.refills_remaining) && medication.refills_remaining >= 0;
  const requested = history.rows.some((row) => row.medication_id === medicationId && ["submitted", "requested", "in_progress"].includes(row.status));
  const canSubmit = enabled && !disabled && medication && known && medication.refills_remaining > 0 &&
    !medications.loading && !medications.error && !history.loading && !history.error && !requested;
  return <div className="care-content">
    <h3>Prescription refills</h3>
    <p>Choose your prescribed medication, then review the request. Submitting a request does not mean a refill is approved or ready.</p>
    {api.mode === "live" && <p className="quiet-label">This prototype uses a simulated pharmacy. Status updates are checked every 20 seconds.</p>}
    <details>
      <summary>How refills work</summary>
      <ol>
        <li>Choose a medicine from your existing prescriptions.</li>
        <li>Check its dosage, remaining refills, and any request already in progress.</li>
        <li>Select Review refill request, then confirm in the conversation.</li>
        <li>Follow progress in Refill request history below.</li>
      </ol>
      <p><strong>Requested:</strong> the request was submitted. <strong>In progress:</strong> the pharmacy is processing it. <strong>Ready:</strong> the pharmacy reports it is ready.</p>
      <p>Zero refills means you should contact your doctor about the next step. It does not mean you should stop taking a medicine.</p>
    </details>
    <RequestAvailability api={api} enabled={enabled} service="Prescription refill service" />
    <RecordFeedback records={medications} label="medications" />
    {!medications.loading && !medications.error && !medications.rows.some((row) => !row.stopped_at) &&
      <p role="status">This account has no active prescriptions yet, so there is nothing to select for a refill. For a demo, ask the presenter to load sample prescriptions for this account. For your own care, contact your care team.</p>}
    {!medications.loading && !medications.error && <section aria-label="Prescription overview">
      <h4>Your prescriptions at a glance</h4>
      <ul className="care-list">{medications.rows.filter(row => !row.stopped_at).map(row => {
        const waiting = history.rows.some(request => request.medication_id === row.id && ["submitted", "requested", "in_progress"].includes(request.status));
        return <li key={row.id}>
          <strong>{row.name} ? {row.dosage}</strong>
          {row.instructions && <p>Saved instructions: {row.instructions}</p>}
          <p>{Number.isInteger(row.refills_remaining) ? `${row.refills_remaining} refill${row.refills_remaining === 1 ? "" : "s"} remaining` : "Refill count not recorded"}</p>
          {waiting && <p>A refill request is already in progress.</p>}
          {row.refills_remaining === 0 && <p>Contact your doctor about renewing this prescription.</p>}
          <button className="secondary" disabled={disabled} onClick={() => setMedicationId(row.id)}>Select {row.name}</button>
        </li>;
      })}</ul>
    </section>}
    <details>
      <summary>Example refill questions</summary>
      <p>Type or say a question, or select one to ask Companion.</p>
      <div className="button-row">{[
        "Which of my prescriptions have refills remaining?",
        "Show the status of my refill requests.",
        ...(medication ? [`Please request a refill for ${medication.name}.`, `Help me message my doctor about renewing ${medication.name}.`] : []),
      ].map(question => <button key={question} className="secondary" disabled={disabled || api.mode !== "live" || !onAsk} onClick={() => onAsk(question)}>{question}</button>)}</div>
      <p>Select a medication above to see examples using its name. A refill request still needs your confirmation.</p>
    </details>
    <form className="care-form message-form" aria-label="Request a prescription refill" onSubmit={(event) => {
      event.preventDefault();
      if (canSubmit) onPropose(medication.id);
    }}>
      <label htmlFor="refill-medication">Medication to refill</label>
        <select id="refill-medication" value={medicationId} disabled={disabled || medications.loading || Boolean(medications.error) || !medications.rows.some(row => !row.stopped_at)}
          onChange={(event) => setMedicationId(event.target.value)}>
          <option value="">{medications.loading ? "Loading medications..." : medications.error ? "Medications could not load" : medications.rows.some(row => !row.stopped_at) ? "Choose a medication" : "No prescriptions on this account"}</option>
          {medications.rows.filter((row) => !row.stopped_at).map((row) =>
            <option key={row.id} value={row.id}>{row.name} · {row.dosage}</option>)}
        </select>
      {medication && <div role="status">
        <p>{known ? `Refills remaining: ${medication.refills_remaining}` : "Remaining refills are unknown. Check with your doctor."}</p>
        {known && medication.refills_remaining === 0 && <p>No refills remain. Contact your doctor for the next step.</p>}
        {requested && <p>A request for this medication is already awaiting review.</p>}
      </div>}
      <button className="primary" disabled={!canSubmit}>Review refill request</button>
      {proposalError && <p className="error" role="alert">{proposalError}</p>}
    </form>
    <button className="secondary" onClick={() => onMessageDoctor(medication)}>Contact my doctor</button>
    {enabled && <RequestHistory records={history} title="Refill request history" kind="refill"
      empty="No refill requests yet." timeZone={timeZone} />}
  </div>;
}
