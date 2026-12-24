"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import * as m from "motion/react-m";
import { nav } from "@/content/site";

/* One pill shared by all links: it rests on the current page and slides to whatever is hovered or focused. */
export function NavLinks() {
  const pathname = usePathname();
  const [hovered, setHovered] = useState<string | null>(null);
  const current = nav.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))?.href ?? null;
  const target = hovered ?? current;

  return (
    <nav className="nav" aria-label="Main" onPointerLeave={() => setHovered(null)}>
      {nav.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.href === pathname ? "page" : undefined}
          onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(item.href)}
          onFocus={(e) => e.currentTarget.matches(":focus-visible") && setHovered(item.href)}
          onBlur={() => setHovered(null)}
        >
          {target === item.href && (
            <m.span
              layoutId="nav-pill"
              className="nav-pill"
              aria-hidden="true"
              transition={{ type: "spring", stiffness: 420, damping: 34 }}
            />
          )}
          <span>{item.label}</span>
        </Link>
      ))}
    </nav>
  );
}
