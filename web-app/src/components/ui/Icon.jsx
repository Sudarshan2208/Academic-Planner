const paths = {
  overview: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.4" />
      <rect x="13.5" y="3.5" width="7" height="4.5" rx="1.4" />
      <rect x="13.5" y="11" width="7" height="9.5" rx="1.4" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.4" />
    </>
  ),
  work: (
    <>
      <path d="M4.5 5.5A1.5 1.5 0 0 1 6 4h9.5L20 8.5V19a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 19V5.5Z" />
      <path d="M15 4v5h5M8.5 12h7M8.5 15.5h5" />
    </>
  ),
  coursework: (
    <>
      <path d="M4 6.2A2.2 2.2 0 0 1 6.2 4H12v16H6.2A2.2 2.2 0 0 0 4 21.8V6.2Z" />
      <path d="M20 6.2A2.2 2.2 0 0 0 17.8 4H12v16h5.8a2.2 2.2 0 0 1 2.2 1.8V6.2Z" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.2" />
      <path d="M3.5 9.5h17M8 3v3.5M16 3v3.5M8 13.5h3M14 13.5h2M8 17h5" />
    </>
  ),
  goals: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="4.5" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
    </>
  ),
  insights: (
    <>
      <path d="M4 19.5h16M7 16V11M12 16V6M17 16v-3.5" />
      <circle cx="7" cy="9.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="4.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="17" cy="11" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  moon: (
    <path d="M19.5 14.8A8 8 0 0 1 9.2 4.5a8.2 8.2 0 1 0 10.3 10.3Z" />
  ),
  user: (
    <>
      <circle cx="12" cy="8.2" r="3.7" />
      <path d="M4.8 19.8c0-3.5 3.2-5.8 7.2-5.8s7.2 2.3 7.2 5.8" />
    </>
  ),
  shield: (
    <>
      <path d="M12 3.2 19 6.1v5.6c0 4.4-3 8.1-7 9.1-4-1-7-4.7-7-9.1V6.1l7-2.9Z" />
      <path d="m9.2 12.2 2 2 3.8-4" />
    </>
  ),
  sparkles: (
    <>
      <path d="m12 3.5 1.8 4.7 4.7 1.8-4.7 1.8L12 16.5l-1.8-4.7-4.7-1.8 4.7-1.8L12 3.5Z" />
      <path d="M18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z" />
    </>
  ),
  bell: (
    <>
      <path d="M6.5 10.5a5.5 5.5 0 0 1 11 0v4l1.7 2.5H4.8l1.7-2.5v-4Z" />
      <path d="M9.8 19.5a2.2 2.2 0 0 0 4.4 0" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4.2 4.2" />
    </>
  ),
  settings: (
    <>
      <path d="M4 7h16M4 12h16M4 17h16" />
      <circle cx="8.5" cy="7" r="1.8" fill="currentColor" stroke="none" />
      <circle cx="15.5" cy="12" r="1.8" fill="currentColor" stroke="none" />
      <circle cx="10.5" cy="17" r="1.8" fill="currentColor" stroke="none" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  chevronRight: <path d="m9 6 6 6-6 6" />,
  chevronLeft: <path d="m15 6-6 6 6 6" />,
  chevronDown: <path d="m6 9 6 6 6-6" />,
  chevronUp: <path d="m18 15-6-6-6 6" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  alert: (
    <>
      <path d="M12 4.2 20.5 19H3.5L12 4.2Z" />
      <path d="M12 9.5v4.5M12 16.5v.2" />
    </>
  ),
  trash: (
    <>
      <path d="M4.5 7h15M9 7V4.8h6V7M6.5 7l1 12.5h9l1-12.5M10 11v5M14 11v5" />
    </>
  ),
  edit: (
    <>
      <path d="M4.5 19.5h4l10-10-4-4-10 10v4Z" />
      <path d="m12.8 7.2 4 4" />
    </>
  ),
  upload: (
    <>
      <path d="M12 15.5V5M7.5 9.5 12 5l4.5 4.5" />
      <path d="M4.5 16v2.5A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5V16" />
    </>
  ),
  download: (
    <>
      <path d="M12 4.5V15M7.5 10.5 12 15l4.5-4.5" />
      <path d="M4.5 16v2.5A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5V16" />
    </>
  ),
  paperclip: (
    <path d="m19.2 11.4-7.8 7.8a4.2 4.2 0 1 1-6-6l8.2-8.2a2.7 2.7 0 0 1 3.8 3.8l-8 8a1.2 1.2 0 0 1-1.7-1.7l7.1-7.1" />
  ),
  megaphone: (
    <>
      <path d="M4 13.5V9.5l12.5-4v12L4 13.5Z" />
      <path d="M7.5 14.5 9 19.5M18.5 9a3.2 3.2 0 0 1 0 5" />
    </>
  ),
  grid: (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1" />
    </>
  ),
  list: (
    <>
      <path d="M8 6.5h12M8 12h12M8 17.5h12" />
      <circle cx="4.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      <circle cx="4.5" cy="12" r="1" fill="currentColor" stroke="none" />
      <circle cx="4.5" cy="17.5" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  logout: (
    <>
      <path d="M14.5 4.5h4a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5h-4" />
      <path d="m9.5 16.5-4.5-4.5 4.5-4.5M5 12h10.5" />
    </>
  ),
  archive: (
    <>
      <rect x="3.5" y="4.5" width="17" height="4" rx="1" />
      <path d="M5 8.5v9.5a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 18V8.5M10 13h4" />
    </>
  ),
  award: (
    <>
      <circle cx="12" cy="9" r="5" />
      <path d="m9 13.5-1.2 7 4.2-2.2 4.2 2.2-1.2-7" />
    </>
  ),
  arrowRight: <path d="M4.5 12h14.5M13.5 6.5 19 12l-5.5 5.5" />,
  switchRole: (
    <>
      <path d="M7 8h11l-3-3M17 16H6l3 3" />
    </>
  ),
  filter: (
    <path d="M4 5.5h16l-6 7.2v5.3l-4 1.5v-6.8L4 5.5Z" />
  ),
  bolt: (
    <path d="M13 3.5 5.5 13h6l-1 7.5 8-9.5h-6l.5-7.5Z" />
  ),
}

export function Icon({ name, size = 18, strokeWidth = 1.65, className = '' }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name] || null}
    </svg>
  )
}
