import Link from "next/link";

const icon = {
  className: "foot__icon",
  viewBox: "0 0 16 16",
  width: 12,
  height: 12,
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.25,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

/** Foot of the sky: projects, then quiet ways to support or reach me. */
export default function FootLinks() {
  return (
    <footer className="foot">
      <nav className="foot__contact" aria-label="Projects, support and contact">
        <Link className="foot__email" href="/projects">
          <svg {...icon}>
            <path d="M8 1.75c.45 3.4 2.85 5.8 6.25 6.25-3.4.45-5.8 2.85-6.25 6.25C7.55 10.85 5.15 8.45 1.75 8 5.15 7.55 7.55 5.15 8 1.75Z" />
          </svg>
          Projects I&apos;m proud of
        </Link>
        <span className="foot__sep" aria-hidden="true">
          ·
        </span>
        <Link className="foot__email" href="/support">
          <svg {...icon}>
            <path d="M8 13.5S2 10 2 5.75A2.75 2.75 0 0 1 8 4.5a2.75 2.75 0 0 1 6 1.25C14 10 8 13.5 8 13.5Z" />
          </svg>
          Support my work
        </Link>
        <span className="foot__sep" aria-hidden="true">
          ·
        </span>
        <Link className="foot__email" href="/contact">
          <svg {...icon}>
            <rect x="2" y="3.5" width="12" height="9" rx="1.5" />
            <path d="m2.5 4.5 5.5 4.25 5.5-4.25" />
          </svg>
          Contact
        </Link>
      </nav>
    </footer>
  );
}
