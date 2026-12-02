const BrandMark = ({ size = 30 }) => (
  <svg
    className="brand-mark"
    width={size}
    height={size}
    viewBox="0 0 32 32"
    aria-hidden="true"
    focusable="false"
  >
    <circle cx="16" cy="16" r="13" fill="none" stroke="currentColor" strokeWidth="1.6" opacity=".28" />
    <circle cx="16" cy="16" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.8" opacity=".55" />
    <circle cx="16" cy="16" r="4" fill="currentColor" />
    <circle cx="24.5" cy="7.5" r="2" fill="var(--accent)" />
  </svg>
);

export default BrandMark;
