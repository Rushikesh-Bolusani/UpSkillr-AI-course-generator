import { useAccount } from "@/lib/useAccount";
import { Link, useLocation } from "react-router-dom";
import { useClerk, UserButton } from "@clerk/react";
import React from "react";
import ThemeToggle from "@/components/ThemeToggle";
import { CiPower } from "react-icons/ci";
import {
  HiOutlineHome,
  HiOutlinePlusCircle,
  HiOutlineShieldCheck,
  HiOutlineSquare3Stack3D,
} from "react-icons/hi2";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const Header = () => {
  const path = useLocation().pathname;
  const { signOut } = useClerk();
  const { isAdmin } = useAccount({ load: true });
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
  return (
    <div className="flex justify-between items-center gap-2 p-5 shadow-sm">
      <div className="flex items-center gap-2">
           <Link className="flex items-center gap-2 cursor-pointer" to={'/'}>
        <img src={"/logo.png"} width={44} height={44} alt="Logo" />{" "}
        <span className="hidden sm:inline font-bold text-xl">AI Course Generator</span>
           </Link>

      </div>
      <div className="md:hidden">
            <DropdownMenu className=''>
              <DropdownMenuTrigger className="p-4">Menu</DropdownMenuTrigger>
              <DropdownMenuContent>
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
                <DropdownMenuItem>
                  <li
                    key={item.id}
                    className={`flex text-xs items-center gap-1 text-muted-foreground cursor-pointer p-3 hover:bg-accent hover:text-foreground rounded-lg mb-3 ${
                      item.path == path && "bg-accent text-foreground"
                    }`}
                  >
                    <div>{item.icon}</div>
                    <h2>{item.name}</h2>
                  </li>
                </DropdownMenuItem>
          </Link>
        )
        ))}
        </DropdownMenuContent>
      </DropdownMenu>
      </div>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <UserButton />
      </div>
    </div>
  );
};

export default Header;
