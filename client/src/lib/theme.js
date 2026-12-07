import { useSyncExternalStore } from "react";

// The class is first set by the inline script in index.html, so the page never flashes the wrong theme.
const isDark = () => document.documentElement.classList.contains("dark");
const listeners = new Set();

export const setTheme = (theme) => {
  document.documentElement.classList.toggle("dark", theme === "dark");
  localStorage.setItem("theme", theme);
  listeners.forEach((l) => l());
};

export const useTheme = () => {
  const dark = useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), isDark);
  return { dark, toggle: () => setTheme(dark ? "light" : "dark") };
};
