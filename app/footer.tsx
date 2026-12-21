import { footerColumns } from "./site-content";

export default function Footer() {
  return (
    <footer className="marketplace-footer">
      <div className="footer-intro">
        <h2>About ma-shu</h2>
        <a className="footer-brand" href="/">
          ma-shu
        </a>
        <p>
          Considered clothing. Independent brands. Discover thoughtful pieces
          and the craft, culture and people behind them.{" "}
          <a className="text-link" href="/about/">
            Our story
          </a>
        </p>
        <p>
          <a className="text-link" href="/brands/onboard/">
            Sell on ma-shu
          </a>
        </p>
      </div>
      <nav className="marketplace-footer-columns" aria-label="Footer">
        {footerColumns.map((column) => (
          <div key={column.title}>
            <h2>{column.title}</h2>
            <ul>
              {column.links.map(([label, href]) => (
                <li key={label}>
                  <a href={href}>{label}</a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="footer-bottom">
        <p>© {new Date().getFullYear()} ma-shu. All rights reserved.</p>
      </div>
    </footer>
  );
}
