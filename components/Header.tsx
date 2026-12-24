import Link from "next/link";
import { NavLinks } from "./NavLinks";
import { ThemeToggle } from "./ThemeToggle";
import { PaletteButton } from "./CommandPalette";

export function Header() {
  return (
    <header className="site-header">
      <div className="container">
        <Link href="/" className="logo" aria-label="Humza Hasan, home">
          humza<span>.</span>hasan
        </Link>
        <NavLinks />
        <div className="header-actions">
          <PaletteButton />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
