import { createRoot } from "react-dom/client";
import { BrowserRouter, useNavigate } from "react-router-dom";
import { ClerkProvider } from "@clerk/react";
import { Toaster } from "react-hot-toast";
import App from "./App";
import { startAnalytics } from "./lib/analytics";
import { useTheme } from "./lib/theme";
import "./index.css";

const key = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

// Clerk's sign-in and account popups follow the app theme.
const darkClerk = { colorPrimary: "#875bf9", colorText: "#fafafa", colorBackground: "#141414", colorInputBackground: "#1f1f1f", colorInputText: "#fafafa" };

const Clerk = ({ children }) => {
  const navigate = useNavigate();
  const { dark } = useTheme();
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
      appearance={{ variables: dark ? darkClerk : { colorPrimary: "#875bf9" } }}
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
        <Toaster position="top-center" toastOptions={{ style: { background: "hsl(var(--popover))", color: "hsl(var(--popover-foreground))", border: "1px solid hsl(var(--border))" } }} />
      </Clerk>
    </BrowserRouter>
  ) : (
    <p className="p-10">Set VITE_CLERK_PUBLISHABLE_KEY in client/.env.local, then restart the dev server.</p>
  )
);
