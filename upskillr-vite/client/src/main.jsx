import { createRoot } from "react-dom/client";
import { BrowserRouter, useNavigate } from "react-router-dom";
import { ClerkProvider } from "@clerk/clerk-react";
import { Toaster } from "react-hot-toast";
import App from "./App";
import { startAnalytics } from "./lib/analytics";
import "./index.css";

const key = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

const Clerk = ({ children }) => {
  const navigate = useNavigate();
  return (
    <ClerkProvider
      publishableKey={key}
      routerPush={(to) => navigate(to)}
      routerReplace={(to) => navigate(to, { replace: true })}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      signInFallbackRedirectUrl="/dashboard"
      signUpFallbackRedirectUrl="/dashboard"
      afterSignOutUrl="/"
    >
      {children}
    </ClerkProvider>
  );
};

startAnalytics();

createRoot(document.getElementById("root")).render(
  key ? (
    <BrowserRouter>
      <Clerk>
        <App />
        <Toaster position="top-center" />
      </Clerk>
    </BrowserRouter>
  ) : (
    <p className="p-10">Set VITE_CLERK_PUBLISHABLE_KEY in client/.env.local, then restart the dev server.</p>
  )
);
