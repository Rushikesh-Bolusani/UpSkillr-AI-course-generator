import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Show } from "@clerk/react";
import { HiBars3, HiXMark } from "react-icons/hi2";
import { RxGithubLogo } from "react-icons/rx";
import Logo from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";

const links = [
  { to: "/explore-course", label: "Explore" },
  { to: "/#how-it-works", label: "How it works" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

const navLinkClass = (to) => ({ isActive }) =>
  // A "/#section" link is never the active page.
  `rounded-lg px-3 py-2 text-sm transition-colors ${isActive && !to.includes("#") ? "text-foreground font-medium" : "text-muted-foreground hover:text-foreground"}`;

const Header = () => {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        <nav className="hidden md:flex items-center gap-1" aria-label="Main">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className={navLinkClass(l.to)} end>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-1 sm:gap-2">
          <ThemeToggle />
          <a
            href="https://github.com/Rushikesh-Bolusani/UpSkillr-AI-course-generator"
            target="_blank"
            rel="noreferrer"
            aria-label="Source code on GitHub"
            className="hidden sm:inline-flex rounded-full p-2 text-xl hover:bg-accent"
          >
            <RxGithubLogo />
          </a>
          <Show when="signed-out">
            <Button asChild variant="ghost" className="hidden sm:inline-flex">
              <Link to="/sign-in">Sign in</Link>
            </Button>
            <Button asChild variant="startButton">
              <Link to="/sign-up">Get started</Link>
            </Button>
          </Show>
          <Show when="signed-in">
            <Button asChild variant="startButton">
              <Link to="/dashboard">Dashboard</Link>
            </Button>
          </Show>
          <button
            type="button"
            className="md:hidden rounded-lg p-2 text-2xl hover:bg-accent"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <HiXMark /> : <HiBars3 />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="md:hidden border-t px-4 py-3 grid gap-1" aria-label="Mobile">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className={navLinkClass(l.to)} onClick={() => setOpen(false)} end>
              {l.label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  );
};

export default Header;
