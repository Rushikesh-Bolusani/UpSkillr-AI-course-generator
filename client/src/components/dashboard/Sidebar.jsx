import { NavLink } from "react-router-dom";
import { useClerk, useUser } from "@clerk/react";
import {
  HiOutlineArrowRightOnRectangle,
  HiOutlineChartBar,
  HiOutlineCog6Tooth,
  HiOutlineHome,
  HiOutlinePlusCircle,
  HiOutlineShieldCheck,
  HiOutlineSparkles,
  HiOutlineSquare3Stack3D,
  HiOutlineUsers,
} from "react-icons/hi2";
import Logo from "@/components/Logo";
import { Progress } from "@/components/ui/progress";
import { useAccount } from "@/lib/useAccount";

// One menu for the desktop sidebar and the mobile header.
export const useMenu = () => {
  const { isAdmin } = useAccount();
  return [
    { name: "Dashboard", icon: HiOutlineHome, path: "/dashboard" },
    { name: "Create Course", icon: HiOutlinePlusCircle, path: "/create-course" },
    { name: "Explore", icon: HiOutlineSquare3Stack3D, path: "/dashboard/explore" },
    { name: "Progress", icon: HiOutlineChartBar, path: "/dashboard/progress" },
    { name: "Upgrade", icon: HiOutlineSparkles, path: "/dashboard/upgrade" },
    ...(isAdmin ? [{ name: "Admin Users", icon: HiOutlineUsers, path: "/dashboard/admin-users" }] : []),
  ];
};

export const navItem = ({ isActive }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
    isActive ? "bg-primary/10 text-brand font-medium" : "text-muted-foreground hover:bg-accent hover:text-foreground"
  }`;

const Usage = () => {
  const { account, isAdmin } = useAccount();
  const count = account?.courseCount ?? 0;
  const limit = account?.courseLimit ?? 2;
  return (
    <div className="rounded-xl border bg-muted/40 p-3">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium">{isAdmin ? "Admin · no limit" : "Free plan"}</span>
        {!isAdmin && <span className="tabular-nums text-muted-foreground">{count}/{limit}</span>}
      </div>
      {isAdmin ? (
        <p className="mt-1 text-xs text-muted-foreground">{count} courses created</p>
      ) : (
        <>
          <Progress value={(count / limit) * 100} className="mt-2 h-1.5" aria-label="Courses used" />
          <p className="mt-2 text-xs text-muted-foreground">
            {count >= limit ? "You've used all your free courses." : `${limit - count} free course${limit - count === 1 ? "" : "s"} left.`}
          </p>
        </>
      )}
    </div>
  );
};

const Sidebar = () => {
  const menu = useMenu();
  const { signOut, openUserProfile } = useClerk();
  const { user } = useUser();
  return (
    <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r bg-card/50 md:flex">
      <div className="flex h-16 items-center px-5 border-b"><Logo to="/dashboard" /></div>
      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto p-3" aria-label="App">
        {menu.map(({ name, icon: Icon, path }) => (
          <NavLink key={path} to={path} end className={navItem}>
            <Icon className="text-lg" /> {name}
          </NavLink>
        ))}
        <button type="button" onClick={() => signOut({ redirectUrl: "/" })} className={navItem({ isActive: false }) + " w-full"}>
          <HiOutlineArrowRightOnRectangle className="text-lg" /> Logout
        </button>
      </nav>
      <div className="space-y-3 border-t p-3">
        <Usage />
        {/* Profile last: the whole card is one button that opens Clerk's account settings. */}
        <button
          type="button"
          onClick={() => openUserProfile()}
          className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <img src={user?.imageUrl} alt="" width={32} height={32} className="size-8 shrink-0 rounded-full bg-muted" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">{user?.fullName || user?.username}</span>
            <span className="block truncate text-xs text-muted-foreground">{user?.primaryEmailAddress?.emailAddress}</span>
          </span>
          <span className="sr-only">Manage account</span>
          <HiOutlineCog6Tooth className="shrink-0 text-lg text-muted-foreground" aria-hidden />
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
