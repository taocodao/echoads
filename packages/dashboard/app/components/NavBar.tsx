"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Same links as the landing page nav (public/home/index.html). Keep the two in sync.
// Demo, Auction, Token and Treasury pages still exist at /demo, /auction, /token, /treasury; they are just not linked.
const NAV_ITEMS = [
  { href: "/#how",        label: "How it works", page: false },
  { href: "/#get",        label: "What you get", page: false },
  { href: "/#faq",        label: "FAQ",          page: false },
  { href: "/decks",       label: "Presentation", page: true  },
  { href: "/player",      label: "Video",        page: true  },
  { href: "/infographic", label: "Infographic",  page: true  },
  { href: "/game",        label: "Demo",         page: true  },
];

export function NavBar() {
  const pathname = usePathname();

  return (
    <header className="az-nav">
      <style>{`
        .az-nav { position: sticky; top: 0; z-index: 50; background: rgba(10,14,26,.92);
          backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px);
          border-bottom: 1px solid rgba(255,255,255,.09); }
        .az-nav-in { display: flex; align-items: center; gap: 28px; height: 72px;
          max-width: 1240px; margin: 0 auto; padding: 0 24px; }
        .az-brand img { height: 32px; width: auto; display: block; }
        .az-links { display: flex; gap: 22px; margin-left: auto; align-items: center; }
        .az-links a { text-decoration: none; font-size: 15px; font-weight: 500; color: #D5DBE8;
          position: relative; padding: 6px 0; white-space: nowrap; }
        .az-links a::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 2px;
          background: #FF6B35; transform: scaleX(0); transform-origin: 0 50%; transition: transform .3s ease; }
        .az-links a:hover { color: #F5F7FB; }
        .az-links a:hover::after, .az-links a[aria-current="page"]::after { transform: scaleX(1); }
        .az-links a[aria-current="page"] { color: #fff; font-weight: 700; }
        .az-cta { background: #FF6B35; color: #1A0D06; font-weight: 700; font-size: 14.5px;
          padding: 12px 18px; border-radius: 999px; text-decoration: none; white-space: nowrap; }
        .az-cta:hover { filter: brightness(1.08); }
        @media (max-width: 900px) {
          .az-nav-in { gap: 14px; padding: 0 14px; height: 64px; }
          .az-brand img { height: 26px; }
          .az-links { overflow-x: auto; gap: 16px; scrollbar-width: none; }
          .az-links::-webkit-scrollbar { display: none; }
          .az-cta { display: none; }
        }
      `}</style>
      <div className="az-nav-in">
        <a className="az-brand" href="/" aria-label="ArenzaTV home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/home/assets/arenza-logo-sm.webp" width={155} height={32} alt="ArenzaTV" />
        </a>
        <nav className="az-links" aria-label="Primary">
          {NAV_ITEMS.map(({ href, label, page }) => {
            const current = page && pathname.startsWith(href);
            // Links back to the static landing page need a full page load
            return page ? (
              <Link key={href} href={href} aria-current={current ? "page" : undefined}>{label}</Link>
            ) : (
              <a key={href} href={href}>{label}</a>
            );
          })}
        </nav>
        <a className="az-cta" href="/#trial">Start free trial &rarr;</a>
      </div>
    </header>
  );
}
