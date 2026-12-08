"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/", label: "Studio" },
  { href: "/wave", label: "Pulse Wave" },
  { href: "/orb", label: "ORB Pulse" },
  { href: "/api-reference", label: "API Reference" },
];

export function SubNav() {
  const pathname = usePathname();
  return (
    <nav className="subnav" aria-label="Product navigation">
      <div className="container">
        {NAV.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`subnav-item${pathname === item.href ? " active" : ""}`}
          >
            {item.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
