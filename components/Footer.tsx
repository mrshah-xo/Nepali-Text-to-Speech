import Link from "next/link";

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-links">
          <Link href="/">Studio</Link>
          <Link href="/wave">Pulse Wave</Link>
          <Link href="/orb">ORB Pulse</Link>
          <Link href="/api-reference">API Reference</Link>
          <a href="https://github.com/mrshah-xo/Nepali-Text-to-Speech" target="_blank" rel="noreferrer">
            GitHub
          </a>
        </div>
        <span className="caption">
          NepalVoice · built by mrshah-xo · Nepali is the first-class language
        </span>
      </div>
    </footer>
  );
}
