import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useClerk, UserButton } from "@clerk/react";
import { HiBars3, HiOutlineArrowRightOnRectangle, HiXMark } from "react-icons/hi2";
import Logo from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import { navItem, useMenu } from "@/components/dashboard/Sidebar";
import { useAccount } from "@/lib/useAccount";

const Header = () => {
  useAccount({ load: true });
  const menu = useMenu();
  const { signOut } = useClerk();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur-lg">
      <div className="flex h-16 items-center justify-between gap-2 px-4 md:px-8">
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="md:hidden rounded-lg p-2 text-2xl hover:bg-accent"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <HiXMark /> : <HiBars3 />}
          </button>
          <Logo to="/dashboard" className="md:hidden" />
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <span className="md:hidden"><UserButton /></span>
        </div>
      </div>
      {open && (
        <nav className="md:hidden grid gap-1 border-t bg-background p-3" aria-label="App">
          {menu.map(({ name, icon: Icon, path }) => (
            <NavLink key={path} to={path} end className={navItem}>
              <Icon className="text-lg" /> {name}
            </NavLink>
          ))}
          <button type="button" onClick={() => signOut({ redirectUrl: "/" })} className={navItem({ isActive: false })}>
            <HiOutlineArrowRightOnRectangle className="text-lg" /> Logout
          </button>
        </nav>
      )}
    </header>
  );
};

export default Header;
