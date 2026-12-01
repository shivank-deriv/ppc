export default function Mark({ ok, size = 30 }) {
  if (ok === true) return (<svg viewBox="0 0 30 30" width={size} height={size} role="img" aria-label="Pass"><circle cx="15" cy="15" r="14" fill="var(--ft)" /><path d="M9 15.5l4 4 8-9" fill="none" stroke="var(--bg)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>);
  if (ok === false) return (<svg viewBox="0 0 30 30" width={size} height={size} role="img" aria-label="Fail"><circle cx="15" cy="15" r="14" fill="var(--rt)" /><path d="M10.5 10.5l9 9M19.5 10.5l-9 9" stroke="var(--bg)" strokeWidth="3" strokeLinecap="round" /></svg>);
  return (<svg viewBox="0 0 30 30" width={size} height={size} role="img" aria-label="Not known yet"><circle cx="15" cy="15" r="13" fill="none" stroke="var(--et)" strokeWidth="2" /><path d="M10 15h10" stroke="var(--et)" strokeWidth="3" strokeLinecap="round" /></svg>);
}
