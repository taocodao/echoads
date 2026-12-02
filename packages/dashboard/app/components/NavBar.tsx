"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Demo, Auction, Token and Treasury pages still exist at /demo, /auction, /token, /treasury; they are just not linked from the nav.
const NAV_ITEMS = [
  { href: "/",             label: "🏠 Home"        },
  { href: "/decks",        label: "📊 Presentation" },
  { href: "/player",       label: "🎥 Video"       },
  { href: "/infographic",  label: "🖼️ Infographic" },
  { href: "/game",         label: "📱 Demo" },
];

// "/" is served by a static landing page, so use a plain anchor to force a full page load
function NavLink({ href, children, ...rest }: React.ComponentProps<typeof Link>) {
  if (href === "/") return <a href="/" {...(rest as React.AnchorHTMLAttributes<HTMLAnchorElement>)}>{children}</a>;
  return <Link href={href} {...rest}>{children}</Link>;
}

export function NavBar() {
  const pathname = usePathname();

  return (
    <header style={{
      padding: "0 0.75rem",
      height: "70px",
      borderBottom: "1px solid rgba(255,255,255,0.08)",
      display: "flex",
      alignItems: "center",
      gap: "0.5rem",
      background: "rgba(15,23,42,0.95)",
      backdropFilter: "blur(16px)",
      position: "sticky",
      top: 0,
      zIndex: 50,
    }}>
      {/* Logo — top-left corner, big */}
      <a href="/" style={{ textDecoration: "none", display: "flex", alignItems: "center", flexShrink: 0, marginTop: 10 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/home/assets/arenza-logo.webp"
          alt="ArenzaTV"
          style={{ height: 52, width: "auto", display: "block" }}
        />
      </a>

      {/* Nav — tight to logo, single row */}
      <nav style={{
        display: "flex",
        gap: "0.05rem",
        flexWrap: "nowrap",
        alignItems: "center",
        minWidth: 0,
        marginLeft: "auto",
      }}>
        {NAV_ITEMS.map(({ href, label }) => {
          const isActive = href === "/" ? pathname === "/" : pathname.startsWith(href);
          return (
            <NavLink
              key={href}
              href={href}
              style={{
                padding: "0.4rem 0.8rem",
                fontSize: "0.95rem",
                fontWeight: isActive ? 700 : 500,
                color: isActive ? "#ffffff" : "#94a3b8",
                textDecoration: "none",
                borderRadius: 8,
                background: isActive
                  ? "linear-gradient(135deg, rgba(59,130,246,0.25), rgba(139,92,246,0.25))"
                  : "transparent",
                border: isActive ? "1px solid rgba(139,92,246,0.4)" : "1px solid transparent",
                boxShadow: isActive ? "0 0 12px rgba(139,92,246,0.15)" : "none",
                transition: "all 0.2s ease",
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}
            >
              {label}
            </NavLink>
          );
        })}
      </nav>
    </header>
  );
}
