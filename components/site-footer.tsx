import Link from 'next/link'
import { Logo } from './logo'

const FOOTER_LINKS = [
  { href: '/fixtures', label: 'Fixtures' },
  { href: '/live', label: 'Live Scores' },
  { href: '/predictions', label: 'Predictions' },
  { href: '/leagues', label: 'Competitions' },
  { href: '/players', label: 'Players' },
  { href: '/players/compare', label: 'Compare Players' },
  { href: '/standings', label: 'Standings' },
  { href: '/statistics', label: 'Statistics' },
  { href: '/odds', label: 'Fair Odds' },
  { href: '/wire', label: 'Insider Wire' },
  { href: '/performance', label: 'Performance' },
  { href: '/methodology', label: 'Methodology' },
  { href: '/about', label: 'About' },
  { href: '/support', label: 'Support' },
  { href: '/responsible-play', label: 'Responsible Play' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms' },
]

export function SiteFooter() {
  const year = new Date().getFullYear()

  return (
    <footer className="mt-10 border-t border-paper/10 bg-[#070d09] text-paper">
      <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.1fr_1fr_0.9fr]">
          <div>
            <Logo tone="dark" />
            <p className="mt-3.5 max-w-sm text-sm leading-relaxed text-paper/70">
              Football intelligence, live match centres, verified player profiles,
              and transparent model probabilities — built on zero-key public feeds.
            </p>
            <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.14em] text-lime">
              Read the game. Don&apos;t trust a guarantee.
            </p>
          </div>

          <nav aria-label="Footer">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-paper/45">
              Directory
            </p>
            <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
              {FOOTER_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    prefetch={false}
                    className="text-xs font-medium text-paper/75 transition-colors hover:text-lime focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-paper/45">
              Data sources
            </p>
            <p className="mt-3 text-xs leading-relaxed text-paper/65">
              Fixtures, tables, and rosters come from ESPN Public Soccer API and
              OpenFootball. Verified player and coach portraits come from
              TheSportsDB and Wikimedia Commons with plain-text attribution.
              Weather uses MET Norway and Open-Meteo. Headlines link to original
              publishers.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-paper/10 pt-5 text-xs text-paper/55 lg:flex-row lg:items-center lg:justify-between">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em]">
            © {year} ParliaBet · Independent football analytics
          </p>
          <p className="max-w-2xl leading-relaxed">
            <span className="font-semibold text-paper/90">18+ · Play responsibly.</span>{' '}
            ParliaBet publishes model probabilities and editorial analysis, not
            guarantees or real-money wagering.{' '}
            <Link href="/responsible-play" prefetch={false} className="underline underline-offset-2 hover:text-lime">
              Support &amp; limits
            </Link>
            .
          </p>
        </div>
      </div>
    </footer>
  )
}
