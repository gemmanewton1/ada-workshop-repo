const ProgressSteps = ({ current, total, label }) => {
  const percent = Math.round(((current + 1) / total) * 100);
  return (
    <div className="progress-steps">
      <div className="progress-meta">
        <span className="eyebrow">
          Step {current + 1} of {total}
        </span>
        {label && <span>{label}</span>}
      </div>
      <div
        className="progress-track"
        role="progressbar"
        aria-label="Onboarding progress"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={current + 1}
      >
        <span className="progress-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
};

export default ProgressSteps;
