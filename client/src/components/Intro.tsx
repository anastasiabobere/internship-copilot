/** The left half of the sign-up and setup screens. */
export function Intro() {
  return (
    <section className="setup-intro">
      <h1>Sign up once. Your scout keeps looking.</h1>
      <p>It checks job sources every morning, reads each ad, and puts the internships that fit you closest to the centre.</p>
      <div className="setup-radar" aria-hidden="true">
        <svg viewBox="0 0 100 100" fill="none" stroke="#33565E" strokeWidth="0.35">
          <circle cx="50" cy="50" r="46" fill="#122930" />
          <circle cx="50" cy="50" r="34" />
          <circle cx="50" cy="50" r="22" />
          <circle cx="50" cy="50" r="10" />
          <path d="M50 4V96M4 50H96" />
        </svg>
        <div className="sweep" />
        <svg viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="2" fill="#E9F1EE" />
          <circle cx="62" cy="38" r="3.4" fill="#FF8A3D" />
          <circle cx="37" cy="58" r="3.4" fill="#FF8A3D" />
          <circle cx="28" cy="30" r="2.8" fill="#9AD4E6" />
          <circle cx="73" cy="66" r="2.8" fill="#9AD4E6" />
          <circle cx="48" cy="83" r="2.4" fill="#5F868E" />
          <circle cx="84" cy="36" r="2.4" fill="#5F868E" />
        </svg>
      </div>
    </section>
  );
}
