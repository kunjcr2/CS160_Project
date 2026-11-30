export default function MedicareInfo({ onAsk, disabled }) {
  const questions = [
    "Explain Medicare Part D in simple language.",
    "How do I check whether my plan covers a medication?",
    "What questions should I ask my plan about prescription costs?",
  ];
  return <div className="care-content">
    <h3>Medicare and prescription coverage</h3>
    <p>General information to help you prepare questions. Your insurance plan is not connected to this app, so we cannot verify your benefits or medication prices.</p>
    <ul className="care-list">
      <li><strong>Part A: hospital insurance</strong><p>Helps cover inpatient hospital care and certain other services.</p></li>
      <li><strong>Part B: medical insurance</strong><p>Helps cover doctor visits, outpatient care, and many preventive services. Some outpatient drugs are covered under specific conditions.</p></li>
      <li><strong>Part C: Medicare Advantage</strong><p>A private-plan alternative to Original Medicare that bundles Part A, Part B, and usually Part D.</p></li>
      <li><strong>Part D: prescription drug coverage</strong><p>Helps pay for prescriptions. Check your plan's covered-drug list, called a formulary, for your specific medicine.</p></li>
    </ul>
    <h4>Example: checking a medication's coverage</h4>
    <p>For a medicine such as the demo patient's Metformin, have the exact name, strength, and pharmacy ready. Ask your plan: Is this medicine covered? What will I pay at this pharmacy? Does it need prior authorization or have quantity limits?</p>
    <p>A refill remaining in this app is not proof of insurance coverage. We do not have a plan or coverage decision for Maggie.</p>
    <h4>Try asking Companion</h4>
    <div className="button-row">{questions.map(question => <button key={question} className="secondary" disabled={disabled} onClick={() => onAsk(question)}>{question}</button>)}</div>
    <h4>Official information</h4>
    <ul>
      <li><a href="https://www.medicare.gov/basics/get-started-with-medicare/medicare-basics/parts-of-medicare" target="_blank" rel="noopener noreferrer">Understand the parts of Medicare</a></li>
      <li><a href="https://www.medicare.gov/health-drug-plans/part-d/what-drug-plans-cover" target="_blank" rel="noopener noreferrer">Check how drug coverage works</a></li>
    </ul>
    <p className="quiet-label">General information reviewed November 30, 2026. Check Medicare.gov and your plan for current details.</p>
  </div>;
}
