import { createRoot } from "react-dom/client";
import { BrowserRouter, useNavigate } from "react-router-dom";
import { ClerkProvider } from "@clerk/react";
import { Toaster } from "react-hot-toast";
import App from "./App";
import { startAnalytics } from "./lib/analytics";
import { useTheme } from "./lib/theme";
import "./index.css";

const key = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

// Clerk's sign-in and account popups follow the app theme (same colors as the tokens in index.css).
// Clerk 6 names: colorForeground/colorInput/colorInputForeground; the old colorText etc. are silently ignored.
const lightClerk = { colorPrimary: "#7c4cf1", colorForeground: "#09090b", colorMutedForeground: "#6b6b76", colorBackground: "#ffffff", colorInput: "#ffffff", colorInputForeground: "#09090b", colorNeutral: "#09090b" };
const darkClerk = { colorPrimary: "#7a4be3", colorForeground: "#f5f5f5", colorMutedForeground: "#a1a1aa", colorBackground: "#111114", colorInput: "#1d1d21", colorInputForeground: "#f5f5f5", colorNeutral: "#ffffff", colorBorder: "#2a2a30" };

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
      appearance={{ variables: dark ? darkClerk : lightClerk }}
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
