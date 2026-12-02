const BrandMark = ({ size = 22 }) => (
  <svg
    className="brand-mark"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    aria-hidden="true"
    focusable="false"
  >
    <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" strokeWidth="1.5" opacity=".28" />
    <circle cx="12" cy="12" r="5.75" fill="none" stroke="currentColor" strokeWidth="1.5" opacity=".6" />
    <circle cx="12" cy="12" r="2.5" fill="currentColor" />
  </svg>
);

export default BrandMark;
