import { useEffect } from "react";
import { useClerk } from "@clerk/clerk-react";

const Logout = () => {
  const { signOut } = useClerk();
  useEffect(() => {
    signOut({ redirectUrl: "/" });
  }, [signOut]);
  return (
    <div className="flex items-center justify-center min-h-screen">
      <p>Logging out...</p>
    </div>
  );
};

export default Logout;
