const ICONS = {
  pin: (
    <>
      <path d="M12 21s6.5-5.6 6.5-10.5a6.5 6.5 0 0 0-13 0C5.5 15.4 12 21 12 21Z" />
      <circle cx="12" cy="10.5" r="2.4" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 20a5.5 5.5 0 0 1 11 0" />
      <path d="M16 5.2a3 3 0 0 1 0 5.6" />
      <path d="M17.5 14.4a5.4 5.4 0 0 1 3 5.6" />
    </>
  ),
  forum: (
    <>
      <path d="M4 5.5h16v10H9l-4.5 3.5V15.5H4z" />
      <path d="M8.5 9h7M8.5 12h4.5" />
    </>
  ),
  mail: (
    <>
      <rect x="3" y="5.5" width="18" height="13" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </>
  ),
  send: (
    <>
      <path d="M21 3 10.5 13.5" />
      <path d="m21 3-6.8 18-3.7-7.5L3 9.8 21 3Z" />
    </>
  ),
  check: <path d="m5 12.5 4.2 4.2L19 6.8" />,
  arrowRight: <path d="M4.5 12h15m-6-6 6 6-6 6" />,
  arrowLeft: <path d="M19.5 12h-15m6 6-6-6 6-6" />,
  shuffle: (
    <>
      <path d="M4 7h3.5c3 0 4 10 7 10H20" />
      <path d="M4 17h3.5c1.2 0 2-.9 2.7-2.3M13.5 10c.9-1.6 2-3 3.5-3H20" />
      <path d="m17.5 4 2.5 3-2.5 3M17.5 14l2.5 3-2.5 3" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </>
  ),
  spark: (
    <path d="M12 3.5 13.6 9l5.4 1.6-5.4 1.6L12 17.6l-1.6-5.4L5 10.6 10.4 9z" />
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </>
  ),
  map: (
    <>
      <path d="M9 4 4 6.5v13L9 17l6 2.5 5-2.5v-13L15 6.5 9 4Z" />
      <path d="M9 4v13M15 6.5v13" />
    </>
  ),
  list: (
    <>
      <path d="M8 7h12M8 12h12M8 17h12" />
      <circle cx="4.5" cy="7" r=".8" fill="currentColor" stroke="none" />
      <circle cx="4.5" cy="12" r=".8" fill="currentColor" stroke="none" />
      <circle cx="4.5" cy="17" r=".8" fill="currentColor" stroke="none" />
    </>
  ),
  expand: (
    <>
      <path d="M14 4h6v6M10 20H4v-6M20 4l-6.5 6.5M4 20l6.5-6.5" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z" />
      <path d="m3 12 9 4.5 9-4.5" />
      <path d="m3 16.5 9 4.5 9-4.5" />
    </>
  ),
};

const Icon = ({ name, size = 16, className = "" }) => (
  <svg
    className={`icon${className ? ` ${className}` : ""}`}
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    {ICONS[name] || null}
  </svg>
);

export default Icon;
