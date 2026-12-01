import './globals.css';
import Link from 'next/link';
import { DATA_DATE } from '@/lib/methodology';

const indexable = process.env.NEXT_PUBLIC_INDEXABLE === '1';
export const metadata = {
  title: { default: 'Fresh or Rotten: is your broker safe where you live?', template: '%s | Fresh or Rotten' },
  description: 'One verdict per broker per country: Fresh or Rotten. Judged on the company that would actually hold your money, with every check published.',
  robots: indexable ? undefined : { index: false, follow: false },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Inter+Tight:wght@700;800&display=swap" rel="stylesheet" />
        <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M8 0a8 8 0 0 0 0 16z' fill='%230b7a43'/%3E%3Cpath d='M8 0a8 8 0 0 1 0 16z' fill='%23a3301e'/%3E%3C/svg%3E" />
      </head>
      <body>
        <header className="top">
          <Link className="logo" href="/"><i aria-hidden="true" />Fresh or Rotten</Link>
          <nav><Link href="/pick">Pick for me</Link><Link href="/how">How we decide</Link></nav>
        </header>
        <main>{children}</main>
        <footer>
          <div className="wrap">
            <p>Trading with borrowed money is risky and most people who do it lose. This is not personal financial advice.</p>
            <p>First, provisional verdicts from public sources, as of {new Date(DATA_DATE + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}. Brokers can correct a fact with evidence, never a verdict. The person who runs this site works for Deriv, which is rated here by the same checks as everyone else. <Link href="/how">How we decide</Link></p>
          </div>
        </footer>
      </body>
    </html>
  );
}
