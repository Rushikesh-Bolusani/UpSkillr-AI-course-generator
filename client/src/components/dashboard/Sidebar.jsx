import { useAccount } from "@/lib/useAccount";
import { Link, useLocation } from "react-router-dom";

import React from "react";
import { Progress } from "@/components/ui/progress";

import { HiOutlineHome } from "react-icons/hi";
import { CiPower } from "react-icons/ci";
import { HiOutlineShieldCheck } from "react-icons/hi";
import { HiOutlinePlusCircle, HiOutlineSquare3Stack3D } from "react-icons/hi2";
import { useClerk, useUser, UserButton } from "@clerk/react";

const Sidebar = () => {
  const path = useLocation().pathname;
  const { signOut } = useClerk();

  const { account, isAdmin } = useAccount();
  const { user } = useUser();
  const handleLogout = async () => {
    await signOut({ redirectUrl: '/' }); // Redirect after logout
  };
  const menu = [
    {
      id: 1,
      name: "Dashboard",
      icon: <HiOutlineHome />,
      path: "/dashboard",
    },
    {
      id: 6,
      name: "Create Course",
      icon: <HiOutlinePlusCircle />,
      path: "/create-course",
    },
    {
      id: 2,
      name: "Explore",
      icon: <HiOutlineSquare3Stack3D />,
      path: "/dashboard/explore",
    },
    {
      id: 3,
      name: "Upgrade",
      icon: <HiOutlineShieldCheck />,
      path: "/dashboard/upgrade",
    },
    ...(isAdmin
      ? [
          {
            id: 5,
            name: "Admin Users",
            icon: <HiOutlineShieldCheck />,
            path: "/dashboard/admin-users",
          },
        ]
      : []),

    {
      id: 4,
      name: "Logout",
      icon: <CiPower />,
      path: "/dashboard/logout",
      isLogout: true,
    },
  ];
  const maxCourses = account?.courseLimit ?? 2;
  const courseCount = account?.courseCount ?? 0;


  // Determine if redirect to upgrade is needed
  const needsUpgrade = !isAdmin && courseCount >= maxCourses;
  return (
    <div className="fixed h-full md:w-64 p-4 shadow-md flex flex-col">
      <Link to="/"><img src={"/logo.png"} width={44} height={44} alt="Logo" /></Link>
      <hr className="my-3" />
      {/* The menu scrolls; usage and profile stay pinned at the bottom. */}
      <div className="min-h-0 flex-1 overflow-y-auto">
      <ul>
        {menu.map((item) => (
             item.isLogout ? (
              <li
              key={item.id}
              className={`flex items-center gap-2 text-muted-foreground cursor-pointer p-3 hover:bg-accent hover:text-foreground rounded-lg mb-3`}
              onClick={handleLogout}
            >
              <div>{item.icon}</div>
              <h2>{item.name}</h2>
            </li>
          ) : (

            <Link to={item.path} key={item.id}>
              <li
                key={item.id}
                className={`flex items-center gap-2 text-muted-foreground cursor-pointer p-3 hover:bg-accent hover:text-foreground rounded-lg mb-3 ${item.path == path && "bg-accent text-foreground"}`}
              >
                
                <div>{item.icon}</div>
                <h2>{item.name}</h2>
              </li>
            </Link>
            )
          ))}
      </ul>
      </div>
      <div className="pt-3">
        <h2 className="text-sm my-2 ">
          {isAdmin ? (
            <Progress value={(courseCount / 100) * 100} />
          ) : (
            <Progress value={(courseCount / maxCourses) * 100} />
          )}
          {isAdmin
            ? `Courses Created: ${courseCount}`
            : `${courseCount} out of ${maxCourses} courses created`}
        </h2>
        {!isAdmin && needsUpgrade && (
          <h2 className="text-xs text-muted-foreground">
            You've used all your free courses. See the Upgrade page for more.
          </h2>
        )}
        {/* Profile sits last; the avatar opens Clerk's account menu (manage account, sign out). */}
        <div className="flex items-center gap-3 mt-4 p-3 rounded-lg bg-muted">
          <UserButton />
          <div className="min-w-0">
            <p className="font-medium text-sm truncate">{user?.fullName || user?.username}</p>
            <p className="text-xs text-muted-foreground truncate">{user?.primaryEmailAddress?.emailAddress}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
