// Decorative Bauhaus compositions. aria-hidden: they carry no information.
export function HeroArt() {
  return (
    <svg viewBox="0 0 400 400" className="hero-art" aria-hidden="true">
      <rect width="400" height="400" fill="#E9B949" />
      <rect x="0" y="260" width="400" height="28" fill="#171717" />
      <rect x="0" y="300" width="400" height="28" fill="#244F9E" />
      <rect x="0" y="340" width="400" height="28" fill="#244735" />
      <circle cx="150" cy="150" r="110" fill="#D9342B" />
      <path d="M200 40 a110 110 0 0 1 0 220 z" fill="#F5F1E8" transform="translate(40 -20) scale(.8)" />
      <rect x="318" y="40" width="42" height="150" fill="#171717" />
    </svg>
  );
}
export function Pattern({ label }) {
  return (
    <div className="pattern" role="img" aria-label={label}>
      <svg viewBox="0 0 120 60" aria-hidden="true"><circle cx="30" cy="30" r="24" fill="#D9342B" /><rect x="60" y="6" width="24" height="48" fill="#244F9E" /><path d="M90 54 a24 24 0 0 1 24 -48 v48z" fill="#E9B949" /></svg>
    </div>
  );
}
