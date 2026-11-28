import Link from "next/link";

/** Foot of the sky: quiet ways to support or reach me. */
export default function FootLinks() {
  return (
    <footer className="foot">
      <nav className="foot__contact" aria-label="Support and contact">
        <Link className="foot__email" href="/support">
          Support my work
        </Link>
        <span className="foot__sep" aria-hidden="true">
          ·
        </span>
        <Link className="foot__email" href="/contact">
          Contact
        </Link>
      </nav>
    </footer>
  );
}
