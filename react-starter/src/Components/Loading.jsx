const Loading = ({ label = "Loading…" }) => (
  <div className="loading-state" role="status" aria-live="polite">
    <div className="loading-skeleton" aria-hidden="true">
      <span className="skeleton-line skeleton-line--lg" />
      <span className="skeleton-line skeleton-line--md" />
      <span className="skeleton-line skeleton-line--sm" />
    </div>
    <span className="sr-only">{label}</span>
  </div>
);

export default Loading;
