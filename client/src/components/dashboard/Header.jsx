import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useClerk, useUser } from "@clerk/react";
import { HiBars3, HiOutlineArrowRightOnRectangle, HiPlus, HiXMark } from "react-icons/hi2";
import Logo from "@/components/Logo";
import ThemeToggle from "@/components/ThemeToggle";
import UserAvatar, { useDefaultPhoto } from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { navItem, useMenu } from "@/components/dashboard/Sidebar";
import { useAccount } from "@/lib/useAccount";

const Header = () => {
  const { account, isAdmin } = useAccount({ load: true });
  const { user } = useUser();
  const defaultPhoto = useDefaultPhoto();
  const atLimit = account && !isAdmin && account.courseCount >= account.courseLimit;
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
          <p className="hidden text-xl text-muted-foreground lg:block">
            Welcome back, <span className="font-medium text-foreground">{user?.firstName || user?.fullName || "Learner"}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button asChild variant="startButton" size="sm">
            <Link to={atLimit ? "/dashboard/upgrade" : "/create-course"}><HiPlus /> New course</Link>
          </Button>
          <ThemeToggle />
          {user && (
            <Link to={`/u/${user.id}`} aria-label="Your profile" className="rounded-full md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <UserAvatar src={user.imageUrl} add={defaultPhoto} />
            </Link>
          )}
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
